"use client";

import { useOptimistic, useTransition } from "react";
import { adjustQuantidade } from "./actions";

export function QuantidadeStepper({
  id,
  quantidade,
}: {
  id: number;
  quantidade: number;
}) {
  const [optimisticQuantidade, setOptimisticQuantidade] =
    useOptimistic(quantidade);
  const [isPending, startTransition] = useTransition();

  function adjust(delta: number) {
    startTransition(async () => {
      setOptimisticQuantidade((q) => Math.max(0, q + delta));
      await adjustQuantidade(id, delta);
    });
  }

  return (
    <div className="inline-flex items-center gap-1">
      <button
        type="button"
        onClick={() => adjust(-1)}
        disabled={isPending || optimisticQuantidade === 0}
        aria-label="Diminuir quantidade"
        className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 text-slate-500 transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-400 dark:hover:border-slate-600 dark:hover:bg-slate-800"
      >
        −
      </button>
      <span className="w-6 text-center tabular-nums text-slate-700 dark:text-slate-300">
        {optimisticQuantidade}
      </span>
      <button
        type="button"
        onClick={() => adjust(1)}
        disabled={isPending}
        aria-label="Aumentar quantidade"
        className="flex h-6 w-6 items-center justify-center rounded-md border border-slate-200 text-slate-500 transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-400 dark:hover:border-slate-600 dark:hover:bg-slate-800"
      >
        +
      </button>
    </div>
  );
}
