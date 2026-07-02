import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

function escapeCsvField(value: unknown): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (/[",;\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

const HEADER = [
  "ID",
  "Produto",
  "Quantidade",
  "Estado",
  "Categoria",
  "Setor",
  "Responsável",
  "Estoque mínimo",
  "Observação",
  "Criado em",
  "Atualizado em",
];

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q");
  const categoria = searchParams.get("categoria");
  const estado = searchParams.get("estado");

  let query = supabase
    .from("inventario_produtos")
    .select("*")
    .order("id", { ascending: true });

  if (q) {
    query = query.or(
      `produto.ilike.%${q}%,setor.ilike.%${q}%,responsavel.ilike.%${q}%`,
    );
  }
  if (categoria) {
    query = query.eq("categoria", categoria);
  }
  if (estado) {
    query = query.eq("estado", estado);
  }

  const { data } = await query;
  const produtos = data ?? [];

  const linhas = produtos.map((p) =>
    [
      p.id,
      p.produto,
      p.quantidade,
      p.estado,
      p.categoria ?? "",
      p.setor ?? "",
      p.responsavel ?? "",
      p.estoque_minimo,
      p.observacao ?? "",
      p.created_at,
      p.updated_at,
    ]
      .map(escapeCsvField)
      .join(";"),
  );

  // BOM no início para o Excel reconhecer UTF-8 corretamente.
  const BOM = String.fromCharCode(0xfeff);
  const csv = BOM + [HEADER.join(";"), ...linhas].join("\n");
  const dataArquivo = new Date().toISOString().slice(0, 10);

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="inventario-${dataArquivo}.csv"`,
    },
  });
}
