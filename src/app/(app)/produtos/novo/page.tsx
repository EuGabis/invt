import Link from "next/link";
import { createProduto } from "../actions";
import { ProdutoForm } from "../produto-form";

export default function NovoProdutoPage() {
  return (
    <div className="mx-auto w-full max-w-2xl px-6 py-8 sm:px-8 lg:py-10">
      <Link
        href="/"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-700"
      >
        ← Voltar
      </Link>
      <h1 className="mb-1 text-2xl font-semibold tracking-tight text-slate-900">
        Novo produto
      </h1>
      <p className="mb-6 text-sm text-slate-500">
        Preencha os dados para adicionar um item ao inventário.
      </p>
      <ProdutoForm action={createProduto} />
    </div>
  );
}
