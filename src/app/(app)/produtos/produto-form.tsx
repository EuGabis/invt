"use client";

import { useActionState } from "react";
import Link from "next/link";
import { ESTADOS, type Produto } from "@/lib/types";
import type { ProdutoFormState } from "./actions";

const initialState: ProdutoFormState = { error: null };

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500";
const labelClass =
  "mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300";
const hintClass = "mt-1 text-xs text-slate-400 dark:text-slate-500";

export function ProdutoForm({
  produto,
  action,
  categoriasExistentes = [],
}: {
  produto?: Produto;
  action: (
    prevState: ProdutoFormState,
    formData: FormData,
  ) => Promise<ProdutoFormState>;
  categoriasExistentes?: string[];
}) {
  const [state, formAction, pending] = useActionState(action, initialState);

  return (
    <form
      action={formAction}
      className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8"
    >
      <div>
        <label className={labelClass}>Produto</label>
        <input
          type="text"
          name="produto"
          required
          placeholder="Ex: Notebook Dell Inspiron"
          defaultValue={produto?.produto}
          className={inputClass}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className={labelClass}>Quantidade</label>
          <input
            type="number"
            name="quantidade"
            min={0}
            required
            defaultValue={produto?.quantidade ?? 0}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Estado</label>
          <select
            name="estado"
            defaultValue={produto?.estado ?? "Novo"}
            className={inputClass}
          >
            {ESTADOS.map((estado) => (
              <option key={estado} value={estado}>
                {estado}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className={labelClass}>Categoria</label>
          <input
            type="text"
            name="categoria"
            list="categorias-existentes"
            placeholder="Ex: Eletrônicos"
            defaultValue={produto?.categoria ?? ""}
            className={inputClass}
          />
          <datalist id="categorias-existentes">
            {categoriasExistentes.map((categoria) => (
              <option key={categoria} value={categoria} />
            ))}
          </datalist>
        </div>
        <div>
          <label className={labelClass}>Estoque mínimo</label>
          <input
            type="number"
            name="estoque_minimo"
            min={0}
            defaultValue={produto?.estoque_minimo ?? 0}
            className={inputClass}
          />
          <p className={hintClass}>
            Deixe 0 para não receber alerta de estoque baixo.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className={labelClass}>Setor</label>
          <input
            type="text"
            name="setor"
            placeholder="Ex: TI"
            defaultValue={produto?.setor ?? ""}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Responsável</label>
          <input
            type="text"
            name="responsavel"
            placeholder="Ex: Maria Silva"
            defaultValue={produto?.responsavel ?? ""}
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label className={labelClass}>Observação</label>
        <textarea
          name="observacao"
          rows={3}
          placeholder="Detalhes adicionais sobre o item..."
          defaultValue={produto?.observacao ?? ""}
          className={inputClass}
        />
      </div>

      {state.error && (
        <p className="rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400">
          {state.error}
        </p>
      )}

      <div className="flex items-center gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-500 disabled:opacity-50"
        >
          {pending ? "Salvando..." : "Salvar"}
        </button>
        <Link
          href="/"
          className="rounded-lg px-4 py-2.5 text-sm font-medium text-slate-500 transition hover:bg-slate-50 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        >
          Cancelar
        </Link>
      </div>
    </form>
  );
}
