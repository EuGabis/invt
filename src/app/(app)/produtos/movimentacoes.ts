import type { SupabaseClient } from "@supabase/supabase-js";
import type { TipoMovimentacao } from "@/lib/types";

export async function logMovimentacao(
  supabase: SupabaseClient,
  params: {
    produtoId: number | null;
    produtoNome: string;
    tipo: TipoMovimentacao;
    descricao: string;
  },
) {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    await supabase.from("inventario_movimentacoes").insert({
      produto_id: params.produtoId,
      produto_nome: params.produtoNome,
      tipo: params.tipo,
      descricao: params.descricao,
      usuario_email: user?.email ?? null,
    });
  } catch {
    // O histórico é best-effort: uma falha aqui (ex: migração ainda não
    // aplicada) não deve impedir a operação principal no produto.
  }
}

export function diffProduto(
  antes: Record<string, unknown>,
  depois: Record<string, unknown>,
  campos: { chave: string; rotulo: string }[],
): string {
  const mudancas = campos
    .filter(({ chave }) => antes[chave] !== depois[chave])
    .map(({ chave, rotulo }) => {
      const de = antes[chave] ?? "—";
      const para = depois[chave] ?? "—";
      return `${rotulo}: ${de} → ${para}`;
    });

  return mudancas.join("; ");
}
