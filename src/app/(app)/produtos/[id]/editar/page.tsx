import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { QrCode } from "@/components/qr-code";
import type { Movimentacao } from "@/lib/types";
import { updateProduto } from "../../actions";
import { getCategoriasExistentes } from "../../data";
import { ProdutoForm } from "../../produto-form";

const TIPO_LABELS: Record<Movimentacao["tipo"], string> = {
  criacao: "Criação",
  atualizacao: "Atualização",
  ajuste_quantidade: "Ajuste de estoque",
  exclusao: "Exclusão",
};

function formatarData(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default async function EditarProdutoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ created?: string; found?: string }>;
}) {
  const { id } = await params;
  const { created, found } = await searchParams;
  const supabase = await createClient();

  const [{ data: produto }, categoriasExistentes, { data: movimentacoes }] =
    await Promise.all([
      supabase.from("inventario_produtos").select("*").eq("id", id).single(),
      getCategoriasExistentes(),
      supabase
        .from("inventario_movimentacoes")
        .select("*")
        .eq("produto_id", id)
        .order("created_at", { ascending: false })
        .limit(20),
    ]);

  if (!produto) {
    notFound();
  }

  const updateProdutoWithId = updateProduto.bind(null, produto.id);
  const codigo = `INV-${produto.id}`;

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-8 sm:py-8 lg:py-10">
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

      {found === "1" && (
        <div className="mb-6 rounded-lg border border-indigo-100 bg-indigo-50 px-4 py-3 text-sm text-indigo-800 dark:border-indigo-500/20 dark:bg-indigo-500/10 dark:text-indigo-300">
          📦 Produto encontrado pela etiqueta escaneada.
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_260px]">
        <ProdutoForm
          produto={produto}
          action={updateProdutoWithId}
          categoriasExistentes={categoriasExistentes}
        />

        <div className="flex flex-col gap-6">
          <div className="flex flex-col items-center gap-3 rounded-xl border border-slate-200 bg-white p-5 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Etiqueta do produto
            </p>
            <div className="rounded-lg bg-white p-2">
              <QrCode value={codigo} size={120} />
            </div>
            <p className="font-mono text-xs text-slate-400 dark:text-slate-500">
              {codigo}
            </p>
            <Link
              href={`/produtos/${produto.id}/etiqueta`}
              target="_blank"
              className="text-sm font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300"
            >
              Abrir para imprimir
            </Link>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <p className="mb-3 text-sm font-medium text-slate-700 dark:text-slate-300">
              Histórico
            </p>
            {!movimentacoes || movimentacoes.length === 0 ? (
              <p className="text-sm text-slate-400 dark:text-slate-500">
                Nenhuma movimentação registrada ainda.
              </p>
            ) : (
              <ul className="space-y-4">
                {(movimentacoes as Movimentacao[]).map((mov) => (
                  <li key={mov.id} className="text-sm">
                    <p className="font-medium text-slate-700 dark:text-slate-300">
                      {TIPO_LABELS[mov.tipo] ?? mov.tipo}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400">
                      {mov.descricao}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">
                      {formatarData(mov.created_at)}
                      {mov.usuario_email ? ` · ${mov.usuario_email}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
