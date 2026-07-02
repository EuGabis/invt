"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getOpenAIClient } from "@/lib/openai";
import { ESTADOS } from "@/lib/types";
import { logMovimentacao } from "./movimentacoes";

export type ScanState = { error: string | null };

const CODIGO_INTERNO_REGEX = /^INV-(\d+)$/;

type Sugestao = {
  produto: string;
  quantidade: number;
  estado: (typeof ESTADOS)[number];
  observacao: string | null;
};

const SYSTEM_PROMPT = `Você ajuda a cadastrar itens em um sistema de inventário de produtos.
Responda SOMENTE com um JSON válido, sem markdown, no formato:
{"produto": string, "quantidade": number, "estado": string, "observacao": string | null}

Regras:
- "produto": nome curto e claro do item.
- "quantidade": use 1 se não for possível saber a quantidade real.
- "estado": escolha exatamente um destes valores: ${ESTADOS.join(", ")}.
- "observacao": detalhes úteis e curtos sobre o item, ou null se não houver nada relevante.`;

function parseSugestao(raw: string): Sugestao {
  const parsed = JSON.parse(raw);
  const estado = ESTADOS.includes(parsed.estado) ? parsed.estado : "Novo";
  const quantidade = Number(parsed.quantidade);

  return {
    produto: String(parsed.produto ?? "Produto não identificado").slice(
      0,
      200,
    ),
    quantidade: Number.isFinite(quantidade) && quantidade > 0 ? quantidade : 1,
    estado,
    observacao: parsed.observacao ? String(parsed.observacao).slice(0, 500) : null,
  };
}

async function salvarSugestao(sugestao: Sugestao, origem: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("inventario_produtos")
    .insert(sugestao)
    .select("id")
    .single();

  if (error || !data) {
    throw new Error("Erro ao salvar produto: " + (error?.message ?? "desconhecido"));
  }

  await logMovimentacao(supabase, {
    produtoId: data.id,
    produtoNome: sugestao.produto,
    tipo: "criacao",
    descricao: `Produto criado via IA (${origem}).`,
  });

  return data.id as number;
}

export async function createProdutoFromCode(
  _prevState: ScanState,
  formData: FormData,
): Promise<ScanState> {
  const code = (formData.get("code") as string)?.trim();
  if (!code) {
    return { error: "Código não informado." };
  }

  // Etiquetas geradas pelo próprio sistema (INV-<id>) apontam direto para o
  // produto existente, sem gastar uma chamada de IA.
  const internoMatch = code.match(CODIGO_INTERNO_REGEX);
  if (internoMatch) {
    const id = Number(internoMatch[1]);
    const supabase = await createClient();
    const { data: produto } = await supabase
      .from("inventario_produtos")
      .select("id")
      .eq("id", id)
      .single();

    if (produto) {
      redirect(`/produtos/${id}/editar?found=1`);
    }
    // Etiqueta de um produto que não existe mais (ex: já foi excluído) —
    // cai para o fluxo normal de identificação por IA abaixo.
  }

  let id: number;
  try {
    const client = getOpenAIClient();
    const completion = await client.chat.completions.create({
      model: "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: `Código escaneado (código de barras ou QR code): "${code}". Se o código não corresponder a um produto conhecido, use o próprio texto do código como nome do produto.`,
        },
      ],
    });

    const raw = completion.choices[0]?.message?.content;
    if (!raw) throw new Error("A IA não retornou uma resposta.");

    const sugestao = parseSugestao(raw);
    sugestao.observacao = [sugestao.observacao, `Código escaneado: ${code}`]
      .filter(Boolean)
      .join(" · ");

    id = await salvarSugestao(sugestao, "código escaneado");
  } catch (e) {
    return {
      error: e instanceof Error ? e.message : "Erro ao identificar o produto.",
    };
  }

  redirect(`/produtos/${id}/editar?created=scan`);
}

export async function createProdutoFromPhoto(
  _prevState: ScanState,
  formData: FormData,
): Promise<ScanState> {
  const imageDataUrl = formData.get("image") as string;
  if (!imageDataUrl || !imageDataUrl.startsWith("data:image")) {
    return { error: "Imagem não capturada." };
  }

  let id: number;
  try {
    const client = getOpenAIClient();
    const completion = await client.chat.completions.create({
      model: "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Identifique o produto nesta foto para cadastro no inventário.",
            },
            { type: "image_url", image_url: { url: imageDataUrl } },
          ],
        },
      ],
    });

    const raw = completion.choices[0]?.message?.content;
    if (!raw) throw new Error("A IA não retornou uma resposta.");

    const sugestao = parseSugestao(raw);
    id = await salvarSugestao(sugestao, "foto");
  } catch (e) {
    return {
      error: e instanceof Error ? e.message : "Erro ao identificar o produto.",
    };
  }

  redirect(`/produtos/${id}/editar?created=scan`);
}
