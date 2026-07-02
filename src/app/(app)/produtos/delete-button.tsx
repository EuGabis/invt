"use client";

import { useTransition } from "react";
import { deleteProduto } from "./actions";

export function DeleteButton({ id }: { id: number }) {
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() => {
        if (confirm("Excluir este produto do inventário?")) {
          startTransition(() => deleteProduto(id));
        }
      }}
      className="text-sm font-medium text-red-600 hover:text-red-500 disabled:opacity-50 dark:text-red-400 dark:hover:text-red-300"
    >
      {isPending ? "Excluindo..." : "Excluir"}
    </button>
  );
}
