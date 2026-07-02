import { createClient } from "@/lib/supabase/server";

export async function getCategoriasExistentes(): Promise<string[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("inventario_produtos")
    .select("categoria")
    .not("categoria", "is", null);

  const categorias = new Set(
    (data ?? [])
      .map((row) => row.categoria as string | null)
      .filter((c): c is string => !!c && c.trim().length > 0),
  );

  return Array.from(categorias).sort((a, b) => a.localeCompare(b, "pt-BR"));
}
