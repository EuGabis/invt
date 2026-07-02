import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { updateProduto } from "../../actions";
import { ProdutoForm } from "../../produto-form";

export default async function EditarProdutoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const { id } = await params;
  const { created } = await searchParams;
  const supabase = await createClient();

  const { data: produto } = await supabase
    .from("inventario_produtos")
    .select("*")
    .eq("id", id)
    .single();

  if (!produto) {
    notFound();
  }

  const updateProdutoWithId = updateProduto.bind(null, produto.id);

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-8 sm:py-8 lg:py-10">
      <Link
        href="/"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
      >
        ← Voltar
      </Link>
      <h1 className="mb-1 text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl">
        Editar produto
      </h1>
      <p className="mb-6 text-sm text-slate-500 dark:text-slate-400">
        #{produto.id} · {produto.produto}
      </p>

      {created === "scan" && (
        <div className="mb-6 rounded-lg border border-indigo-100 bg-indigo-50 px-4 py-3 text-sm text-indigo-800 dark:border-indigo-500/20 dark:bg-indigo-500/10 dark:text-indigo-300">
          ✨ Produto criado automaticamente pela IA a partir do scan. Revise os
          campos abaixo antes de continuar.
        </div>
      )}

      <ProdutoForm produto={produto} action={updateProdutoWithId} />
    </div>
  );
}
