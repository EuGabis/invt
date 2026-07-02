import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Toast } from "@/components/toast";
import { ESTADOS, type Movimentacao, type Produto } from "@/lib/types";
import { getCategoriasExistentes } from "./produtos/data";
import { DeleteButton } from "./produtos/delete-button";
import { QuantidadeStepper } from "./produtos/quantidade-stepper";

const ESTADO_STYLES: Record<string, string> = {
  Novo: "bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-600/20 dark:bg-blue-500/10 dark:text-blue-400 dark:ring-blue-400/20",
  Bom: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-400/20",
  Regular:
    "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-400/20",
  Danificado:
    "bg-red-50 text-red-700 ring-1 ring-inset ring-red-600/20 dark:bg-red-500/10 dark:text-red-400 dark:ring-red-400/20",
  "Em manutenção":
    "bg-orange-50 text-orange-700 ring-1 ring-inset ring-orange-600/20 dark:bg-orange-500/10 dark:text-orange-400 dark:ring-orange-400/20",
};

const ATENCAO = new Set(["Danificado", "Em manutenção"]);

const TOAST_MESSAGES: Record<string, string> = {
  created: "Produto criado com sucesso.",
  updated: "Produto atualizado com sucesso.",
};

function estoqueBaixo(produto: Produto) {
  return produto.estoque_minimo > 0 && produto.quantidade <= produto.estoque_minimo;
}

function formatarDataCurta(iso: string) {
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    categoria?: string;
    estado?: string;
    msg?: string;
  }>;
}) {
  const { q, categoria, estado, msg } = await searchParams;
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
  if (categoria) {
    query = query.eq("categoria", categoria);
  }
  if (estado) {
    query = query.eq("estado", estado);
  }

  const [{ data, error }, categoriasExistentes, { data: atividade }] =
    await Promise.all([
      query,
      getCategoriasExistentes(),
      supabase
        .from("inventario_movimentacoes")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(8),
    ]);

  const produtos = (data ?? []) as Produto[];

  const totalItens = produtos.length;
  const totalQuantidade = produtos.reduce((sum, p) => sum + p.quantidade, 0);
  const precisamAtencao = produtos.filter((p) => ATENCAO.has(p.estado)).length;
  const estoqueBaixoCount = produtos.filter(estoqueBaixo).length;

  const filtrosAtivos = new URLSearchParams();
  if (q) filtrosAtivos.set("q", q);
  if (categoria) filtrosAtivos.set("categoria", categoria);
  if (estado) filtrosAtivos.set("estado", estado);
  const exportarHref = `/produtos/exportar${filtrosAtivos.toString() ? `?${filtrosAtivos.toString()}` : ""}`;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-8 sm:py-8 lg:py-10">
      {msg && TOAST_MESSAGES[msg] && (
        <Toast message={TOAST_MESSAGES[msg]} clearParam="/" />
      )}

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 sm:mb-8">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl">
            Produtos
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Gerencie o inventário de produtos da empresa.
          </p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
          <Link
            href={exportarHref}
            className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 sm:flex-none"
          >
            <DownloadIcon className="h-4 w-4" />
            Exportar CSV
          </Link>
          <Link
            href="/produtos/scanear"
            className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 sm:flex-none"
          >
            <ScanIcon className="h-4 w-4" />
            Escanear
          </Link>
          <Link
            href="/produtos/novo"
            className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-500 sm:flex-none"
          >
            <PlusIcon className="h-4 w-4" />
            Novo produto
          </Link>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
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
          label="Estoque baixo"
          value={estoqueBaixoCount}
          icon={TrendDownIcon}
          accent={estoqueBaixoCount > 0 ? "warning" : "default"}
        />
        <StatCard
          label="Precisam de atenção"
          value={precisamAtencao}
          icon={AlertIcon}
          accent={precisamAtencao > 0 ? "warning" : "default"}
        />
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <form className="flex flex-wrap items-end gap-3 border-b border-slate-200 px-4 py-4 dark:border-slate-800 sm:px-5">
          <div className="relative min-w-[220px] flex-1">
            <label className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-slate-400">
              Buscar
            </label>
            <SearchIcon className="pointer-events-none absolute left-3 top-[38px] h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            <input
              type="text"
              name="q"
              defaultValue={q}
              placeholder="Produto, setor ou responsável..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-950"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-slate-400">
              Categoria
            </label>
            <select
              name="categoria"
              defaultValue={categoria ?? ""}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="">Todas</option>
              {categoriasExistentes.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-500 dark:text-slate-400">
              Estado
            </label>
            <select
              name="estado"
              defaultValue={estado ?? ""}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="">Todos</option>
              {ESTADOS.map((e) => (
                <option key={e} value={e}>
                  {e}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
          >
            Filtrar
          </button>

          {(q || categoria || estado) && (
            <Link
              href="/"
              className="text-sm font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
            >
              Limpar
            </Link>
          )}

          <p className="ml-auto self-center text-xs text-slate-400 dark:text-slate-500">
            {totalItens} {totalItens === 1 ? "produto" : "produtos"}
          </p>
        </form>

        {error && (
          <p className="px-5 py-4 text-sm text-red-600 dark:text-red-400">
            Erro ao carregar produtos: {error.message}
          </p>
        )}

        {!error && produtos.length === 0 ? (
          <EmptyState hasQuery={!!(q || categoria || estado)} />
        ) : (
          <>
            {/* Tabela — telas sm e maiores */}
            <div className="hidden overflow-x-auto sm:block">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] uppercase tracking-wide text-slate-400 dark:border-slate-800 dark:text-slate-500">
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
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {produtos.map((produto) => (
                    <tr
                      key={produto.id}
                      className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-400 dark:text-slate-500">
                        #{produto.id}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-900 dark:text-slate-100">
                          {produto.produto}
                        </p>
                        {produto.categoria && (
                          <p className="text-xs text-slate-400 dark:text-slate-500">
                            {produto.categoria}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <QuantidadeStepper
                            id={produto.id}
                            quantidade={produto.quantidade}
                          />
                          {estoqueBaixo(produto) && (
                            <span
                              title={`Estoque mínimo: ${produto.estoque_minimo}`}
                              className="inline-flex items-center rounded-full bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 ring-1 ring-inset ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-400/20"
                            >
                              baixo
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${
                            ESTADO_STYLES[produto.estado] ??
                            "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-500/10 dark:bg-slate-800 dark:text-slate-300"
                          }`}
                        >
                          {produto.estado}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600 dark:text-slate-400">
                        {produto.setor ?? "—"}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600 dark:text-slate-400">
                        {produto.responsavel ?? "—"}
                      </td>
                      <td className="max-w-xs truncate px-5 py-3.5 text-slate-500 dark:text-slate-500">
                        {produto.observacao ?? "—"}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-4">
                          <Link
                            href={`/produtos/${produto.id}/editar`}
                            className="text-sm font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300"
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

            {/* Cards — telas menores que sm */}
            <ul className="divide-y divide-slate-100 dark:divide-slate-800 sm:hidden">
              {produtos.map((produto) => (
                <li key={produto.id} className="px-4 py-4">
                  <div className="mb-2 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-slate-900 dark:text-slate-100">
                        {produto.produto}
                      </p>
                      <p className="font-mono text-xs text-slate-400 dark:text-slate-500">
                        #{produto.id}
                        {produto.categoria ? ` · ${produto.categoria}` : ""}
                      </p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-medium ${
                        ESTADO_STYLES[produto.estado] ??
                        "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-500/10 dark:bg-slate-800 dark:text-slate-300"
                      }`}
                    >
                      {produto.estado}
                    </span>
                  </div>

                  <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600 dark:text-slate-400">
                    <span>{produto.setor ?? "Sem setor"}</span>
                    <span>{produto.responsavel ?? "Sem responsável"}</span>
                  </div>

                  {produto.observacao && (
                    <p className="mb-3 text-sm text-slate-500 dark:text-slate-500">
                      {produto.observacao}
                    </p>
                  )}

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <QuantidadeStepper
                        id={produto.id}
                        quantidade={produto.quantidade}
                      />
                      {estoqueBaixo(produto) && (
                        <span className="inline-flex items-center rounded-full bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 ring-1 ring-inset ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-400/20">
                          baixo
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-4">
                      <Link
                        href={`/produtos/${produto.id}/editar`}
                        className="text-sm font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300"
                      >
                        Editar
                      </Link>
                      <DeleteButton id={produto.id} />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <div className="mt-6 rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <ClockIcon className="h-4 w-4 text-slate-400 dark:text-slate-500" />
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            Atividade recente
          </p>
        </div>
        {!atividade || atividade.length === 0 ? (
          <p className="px-5 py-6 text-sm text-slate-400 dark:text-slate-500">
            Nenhuma movimentação registrada ainda.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {(atividade as Movimentacao[]).map((mov) => (
              <li
                key={mov.id}
                className="flex items-center justify-between gap-4 px-5 py-3 text-sm"
              >
                <div className="min-w-0">
                  {mov.produto_id ? (
                    <Link
                      href={`/produtos/${mov.produto_id}/editar`}
                      className="font-medium text-slate-800 hover:text-indigo-600 dark:text-slate-200 dark:hover:text-indigo-400"
                    >
                      {mov.produto_nome}
                    </Link>
                  ) : (
                    <span className="font-medium text-slate-500 dark:text-slate-400">
                      {mov.produto_nome}
                    </span>
                  )}
                  <p className="truncate text-slate-500 dark:text-slate-400">
                    {mov.descricao}
                  </p>
                </div>
                <span className="shrink-0 whitespace-nowrap text-xs text-slate-400 dark:text-slate-500">
                  {formatarDataCurta(mov.created_at)}
                </span>
              </li>
            ))}
          </ul>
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
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:gap-4 sm:p-5">
      <div
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg sm:h-10 sm:w-10 ${
          isWarning
            ? "bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400"
            : "bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-400"
        }`}
      >
        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
      </div>
      <div className="min-w-0">
        <p className="truncate text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400 sm:text-xs">
          {label}
        </p>
        <p className="mt-0.5 text-xl font-semibold text-slate-900 dark:text-slate-100 sm:text-2xl">
          {value}
        </p>
      </div>
    </div>
  );
}

function EmptyState({ hasQuery }: { hasQuery: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
        <BoxIcon className="h-6 w-6" />
      </div>
      <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
        {hasQuery
          ? "Nenhum produto encontrado para esse filtro."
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

function DownloadIcon({ className }: { className?: string }) {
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
        d="M12 3v12m0 0 4-4m-4 4-4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"
      />
    </svg>
  );
}

function ClockIcon({ className }: { className?: string }) {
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
        d="M12 8v4l2.5 2.5M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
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

function TrendDownIcon({ className }: { className?: string }) {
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
        d="M3 7l6.5 6.5 4-4L21 17m0 0h-5.5M21 17v-5.5"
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
