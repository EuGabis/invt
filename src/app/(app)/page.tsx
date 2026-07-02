import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { DeleteButton } from "./produtos/delete-button";
import type { Produto } from "@/lib/types";

const ESTADO_STYLES: Record<string, string> = {
  Novo: "bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-600/20",
  Bom: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20",
  Regular: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20",
  Danificado: "bg-red-50 text-red-700 ring-1 ring-inset ring-red-600/20",
  "Em manutenção":
    "bg-orange-50 text-orange-700 ring-1 ring-inset ring-orange-600/20",
};

const ATENCAO = new Set(["Danificado", "Em manutenção"]);

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const supabase = await createClient();

  let query = supabase
    .from("inventario_produtos")
    .select("*")
    .order("id", { ascending: true });

  if (q) {
    query = query.or(
      `produto.ilike.%${q}%,setor.ilike.%${q}%,responsavel.ilike.%${q}%`,
    );
  }

  const { data, error } = await query;
  const produtos = (data ?? []) as Produto[];

  const totalItens = produtos.length;
  const totalQuantidade = produtos.reduce((sum, p) => sum + p.quantidade, 0);
  const precisamAtencao = produtos.filter((p) =>
    ATENCAO.has(p.estado),
  ).length;

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-8 sm:px-8 lg:py-10">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Produtos
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Gerencie o inventário de produtos da empresa.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/produtos/scanear"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <ScanIcon className="h-4 w-4" />
            Escanear produto
          </Link>
          <Link
            href="/produtos/novo"
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-500"
          >
            <PlusIcon className="h-4 w-4" />
            Novo produto
          </Link>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Produtos cadastrados"
          value={totalItens}
          icon={BoxIcon}
        />
        <StatCard
          label="Itens em estoque"
          value={totalQuantidade}
          icon={LayersIcon}
        />
        <StatCard
          label="Precisam de atenção"
          value={precisamAtencao}
          icon={AlertIcon}
          accent={precisamAtencao > 0 ? "warning" : "default"}
        />
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <form className="relative w-full max-w-xs">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              name="q"
              defaultValue={q}
              placeholder="Buscar por produto, setor ou responsável..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20"
            />
          </form>
          <p className="text-xs text-slate-400">
            {totalItens} {totalItens === 1 ? "produto" : "produtos"}
          </p>
        </div>

        {error && (
          <p className="px-5 py-4 text-sm text-red-600">
            Erro ao carregar produtos: {error.message}
          </p>
        )}

        {!error && produtos.length === 0 ? (
          <EmptyState hasQuery={!!q} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] uppercase tracking-wide text-slate-400">
                  <th className="px-5 py-3 font-medium">ID</th>
                  <th className="px-5 py-3 font-medium">Produto</th>
                  <th className="px-5 py-3 font-medium">Qtd.</th>
                  <th className="px-5 py-3 font-medium">Estado</th>
                  <th className="px-5 py-3 font-medium">Setor</th>
                  <th className="px-5 py-3 font-medium">Responsável</th>
                  <th className="px-5 py-3 font-medium">Observação</th>
                  <th className="px-5 py-3 font-medium"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {produtos.map((produto) => (
                  <tr
                    key={produto.id}
                    className="transition-colors hover:bg-slate-50/70"
                  >
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-400">
                      #{produto.id}
                    </td>
                    <td className="px-5 py-3.5 font-medium text-slate-900">
                      {produto.produto}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {produto.quantidade}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${
                          ESTADO_STYLES[produto.estado] ??
                          "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-500/10"
                        }`}
                      >
                        {produto.estado}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {produto.setor ?? "—"}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">
                      {produto.responsavel ?? "—"}
                    </td>
                    <td className="max-w-xs truncate px-5 py-3.5 text-slate-500">
                      {produto.observacao ?? "—"}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-4">
                        <Link
                          href={`/produtos/${produto.id}/editar`}
                          className="text-sm font-medium text-indigo-600 hover:text-indigo-500"
                        >
                          Editar
                        </Link>
                        <DeleteButton id={produto.id} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  accent = "default",
}: {
  label: string;
  value: number;
  icon: (props: { className?: string }) => React.ReactElement;
  accent?: "default" | "warning";
}) {
  const isWarning = accent === "warning";
  return (
    <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
          isWarning ? "bg-amber-50 text-amber-600" : "bg-indigo-50 text-indigo-600"
        }`}
      >
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
          {label}
        </p>
        <p className="mt-0.5 text-2xl font-semibold text-slate-900">
          {value}
        </p>
      </div>
    </div>
  );
}

function EmptyState({ hasQuery }: { hasQuery: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
        <BoxIcon className="h-6 w-6" />
      </div>
      <p className="text-sm font-medium text-slate-700">
        {hasQuery
          ? "Nenhum produto encontrado para essa busca."
          : "Nenhum produto cadastrado ainda."}
      </p>
      {!hasQuery && (
        <Link
          href="/produtos/novo"
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-500"
        >
          <PlusIcon className="h-4 w-4" />
          Cadastrar o primeiro produto
        </Link>
      )}
    </div>
  );
}

function PlusIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      className={className}
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
    </svg>
  );
}

function ScanIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      className={className}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4 7V5a1 1 0 0 1 1-1h2M4 17v2a1 1 0 0 0 1 1h2m10-14h2a1 1 0 0 1 1 1v2m-3 12h2a1 1 0 0 0 1-1v-2M4 12h16"
      />
    </svg>
  );
}

function SearchIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      className={className}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m21 21-5.2-5.2m0 0a7.2 7.2 0 1 0-10.184 0 7.2 7.2 0 0 0 10.185 0Z"
      />
    </svg>
  );
}

function BoxIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      className={className}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M21 8.5 12 4 3 8.5m18 0-9 4.5m9-4.5v7L12 20m0-7.5L3 8.5m9 4.5V20m-9-11.5v7L12 20"
      />
    </svg>
  );
}

function LayersIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      className={className}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m12 3 9 4.9-9 4.9-9-4.9L12 3Zm-9 9 9 4.9 9-4.9M3 16.1 12 21l9-4.9"
      />
    </svg>
  );
}

function AlertIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      className={className}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 9v4m0 4h.01M10.29 3.86 1.82 18a1.5 1.5 0 0 0 1.28 2.25h17.8A1.5 1.5 0 0 0 22.18 18L13.71 3.86a1.5 1.5 0 0 0-2.42 0Z"
      />
    </svg>
  );
}
