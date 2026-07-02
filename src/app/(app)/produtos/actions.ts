"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type ProdutoFormState = { error: string | null };

function parseProdutoForm(formData: FormData) {
  const quantidadeRaw = formData.get("quantidade") as string;
  const quantidade = Number(quantidadeRaw);

  return {
    produto: (formData.get("produto") as string)?.trim(),
    quantidade: Number.isFinite(quantidade) ? quantidade : 0,
    estado: (formData.get("estado") as string)?.trim() || "Novo",
    setor: (formData.get("setor") as string)?.trim() || null,
    responsavel: (formData.get("responsavel") as string)?.trim() || null,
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

  const { error } = await supabase.from("inventario_produtos").insert(values);

  if (error) {
    return { error: "Erro ao salvar produto: " + error.message };
  }

  revalidatePath("/");
  redirect("/");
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

  const { error } = await supabase
    .from("inventario_produtos")
    .update(values)
    .eq("id", id);

  if (error) {
    return { error: "Erro ao atualizar produto: " + error.message };
  }

  revalidatePath("/");
  redirect("/");
}

export async function deleteProduto(id: number) {
  const supabase = await createClient();
  const { error } = await supabase.from("inventario_produtos").delete().eq("id", id);

  if (error) {
    throw new Error("Erro ao excluir produto: " + error.message);
  }

  revalidatePath("/");
}
