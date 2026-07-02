import Link from "next/link";
import { createProduto } from "../actions";
import { getCategoriasExistentes } from "../data";
import { ProdutoForm } from "../produto-form";

export default async function NovoProdutoPage() {
  const categoriasExistentes = await getCategoriasExistentes();

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-8 sm:py-8 lg:py-10">
      <Link
        href="/"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
      >
        ← Voltar
      </Link>
      <h1 className="mb-1 text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl">
        Novo produto
      </h1>
      <p className="mb-6 text-sm text-slate-500 dark:text-slate-400">
        Preencha os dados para adicionar um item ao inventário.
      </p>
      <ProdutoForm action={createProduto} categoriasExistentes={categoriasExistentes} />
    </div>
  );
}
