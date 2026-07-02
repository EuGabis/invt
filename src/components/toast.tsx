"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const VARIANT_STYLES = {
  success:
    "border-emerald-100 bg-emerald-50 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400",
  info: "border-indigo-100 bg-indigo-50 text-indigo-700 dark:border-indigo-500/20 dark:bg-indigo-500/10 dark:text-indigo-400",
};

export function Toast({
  message,
  variant = "success",
  clearParam,
}: {
  message: string;
  variant?: keyof typeof VARIANT_STYLES;
  clearParam: string;
}) {
  const [visible, setVisible] = useState(true);
  const router = useRouter();

  useEffect(() => {
    router.replace(clearParam, { scroll: false });
    const timer = setTimeout(() => setVisible(false), 4000);
    return () => clearTimeout(timer);
  }, [router, clearParam]);

  if (!visible) return null;

  return (
    <div
      className={`mb-6 flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${VARIANT_STYLES[variant]}`}
    >
      <span>{message}</span>
      <button
        type="button"
        onClick={() => setVisible(false)}
        aria-label="Fechar"
        className="shrink-0 opacity-60 transition hover:opacity-100"
      >
        ✕
      </button>
    </div>
  );
}
