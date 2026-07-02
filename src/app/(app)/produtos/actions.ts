"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { diffProduto, logMovimentacao } from "./movimentacoes";

export type ProdutoFormState = { error: string | null };

const CAMPOS_DIFF = [
  { chave: "produto", rotulo: "Produto" },
  { chave: "quantidade", rotulo: "Quantidade" },
  { chave: "estado", rotulo: "Estado" },
  { chave: "categoria", rotulo: "Categoria" },
  { chave: "setor", rotulo: "Setor" },
  { chave: "responsavel", rotulo: "Responsável" },
  { chave: "estoque_minimo", rotulo: "Estoque mínimo" },
  { chave: "observacao", rotulo: "Observação" },
];

function parseProdutoForm(formData: FormData) {
  const quantidadeRaw = formData.get("quantidade") as string;
  const quantidade = Number(quantidadeRaw);
  const estoqueMinimoRaw = formData.get("estoque_minimo") as string;
  const estoqueMinimo = Number(estoqueMinimoRaw);

  return {
    produto: (formData.get("produto") as string)?.trim(),
    quantidade: Number.isFinite(quantidade) ? quantidade : 0,
    estado: (formData.get("estado") as string)?.trim() || "Novo",
    categoria: (formData.get("categoria") as string)?.trim() || null,
    setor: (formData.get("setor") as string)?.trim() || null,
    responsavel: (formData.get("responsavel") as string)?.trim() || null,
    estoque_minimo: Number.isFinite(estoqueMinimo) && estoqueMinimo > 0 ? estoqueMinimo : 0,
    observacao: (formData.get("observacao") as string)?.trim() || null,
  };
}

export async function createProduto(
  _prevState: ProdutoFormState,
  formData: FormData,
): Promise<ProdutoFormState> {
  const supabase = await createClient();
  const values = parseProdutoForm(formData);

  if (!values.produto) {
    return { error: "Informe o nome do produto." };
  }
  if (values.quantidade < 0) {
    return { error: "Quantidade não pode ser negativa." };
  }

  const { data, error } = await supabase
    .from("inventario_produtos")
    .insert(values)
    .select("id")
    .single();

  if (error || !data) {
    return { error: "Erro ao salvar produto: " + (error?.message ?? "desconhecido") };
  }

  await logMovimentacao(supabase, {
    produtoId: data.id,
    produtoNome: values.produto,
    tipo: "criacao",
    descricao: "Produto criado manualmente.",
  });

  revalidatePath("/");
  redirect("/?msg=created");
}

export async function updateProduto(
  id: number,
  _prevState: ProdutoFormState,
  formData: FormData,
): Promise<ProdutoFormState> {
  const supabase = await createClient();
  const values = parseProdutoForm(formData);

  if (!values.produto) {
    return { error: "Informe o nome do produto." };
  }
  if (values.quantidade < 0) {
    return { error: "Quantidade não pode ser negativa." };
  }

  const { data: antes } = await supabase
    .from("inventario_produtos")
    .select("*")
    .eq("id", id)
    .single();

  const { error } = await supabase
    .from("inventario_produtos")
    .update(values)
    .eq("id", id);

  if (error) {
    return { error: "Erro ao atualizar produto: " + error.message };
  }

  if (antes) {
    const descricao = diffProduto(antes, values, CAMPOS_DIFF);
    if (descricao) {
      await logMovimentacao(supabase, {
        produtoId: id,
        produtoNome: values.produto,
        tipo: "atualizacao",
        descricao,
      });
    }
  }

  revalidatePath("/");
  redirect("/?msg=updated");
}

export async function adjustQuantidade(id: number, delta: number) {
  const supabase = await createClient();
  const { data: current, error: fetchError } = await supabase
    .from("inventario_produtos")
    .select("produto, quantidade")
    .eq("id", id)
    .single();

  if (fetchError || !current) {
    throw new Error(
      "Erro ao buscar produto: " + (fetchError?.message ?? "desconhecido"),
    );
  }

  const novaQuantidade = Math.max(0, current.quantidade + delta);

  const { error } = await supabase
    .from("inventario_produtos")
    .update({ quantidade: novaQuantidade })
    .eq("id", id);

  if (error) {
    throw new Error("Erro ao ajustar quantidade: " + error.message);
  }

  await logMovimentacao(supabase, {
    produtoId: id,
    produtoNome: current.produto,
    tipo: "ajuste_quantidade",
    descricao: `Quantidade ajustada: ${current.quantidade} → ${novaQuantidade} (${delta > 0 ? "+" : ""}${delta}).`,
  });

  revalidatePath("/");
}

export async function deleteProduto(id: number) {
  const supabase = await createClient();

  const { data: produto } = await supabase
    .from("inventario_produtos")
    .select("produto")
    .eq("id", id)
    .single();

  if (produto) {
    await logMovimentacao(supabase, {
      produtoId: id,
      produtoNome: produto.produto,
      tipo: "exclusao",
      descricao: "Produto excluído do inventário.",
    });
  }

  const { error } = await supabase.from("inventario_produtos").delete().eq("id", id);

  if (error) {
    throw new Error("Erro ao excluir produto: " + error.message);
  }

  revalidatePath("/");
}
