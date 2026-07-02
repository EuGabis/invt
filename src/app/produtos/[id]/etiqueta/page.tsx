import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { QrCode } from "@/components/qr-code";
import { PrintButton } from "./print-button";

export default async function EtiquetaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: produto } = await supabase
    .from("inventario_produtos")
    .select("*")
    .eq("id", id)
    .single();

  if (!produto) {
    notFound();
  }

  const codigo = `INV-${produto.id}`;

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 p-8">
      <div className="flex w-full max-w-xs flex-col items-center gap-2 print:hidden">
        <Link
          href={`/produtos/${produto.id}/editar`}
          className="text-sm font-medium text-slate-500 hover:text-slate-700"
        >
          ← Voltar para o produto
        </Link>
        <PrintButton />
      </div>

      <div className="flex flex-col items-center gap-3 rounded-xl border border-slate-200 bg-white px-10 py-8 text-slate-900 shadow-sm print:border-none print:shadow-none">
        <QrCode value={codigo} size={200} />
        <p className="text-center text-lg font-semibold">{produto.produto}</p>
        <p className="font-mono text-sm text-slate-500">{codigo}</p>
      </div>
    </div>
  );
}
