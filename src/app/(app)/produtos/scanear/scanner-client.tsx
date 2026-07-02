"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Html5Qrcode } from "html5-qrcode";
import {
  createProdutoFromCode,
  createProdutoFromPhoto,
  type ScanState,
} from "../scan-actions";

const CONTAINER_ID = "scanner-viewport";
const MAX_PHOTO_WIDTH = 1024;
const initialState: ScanState = { error: null };

type Status = "starting" | "scanning" | "no-camera" | "processing";

// html5-qrcode's stop() throws synchronously (not a rejected promise) when
// called while the scanner isn't actively running — guard against that.
async function safeStop(scanner: Html5Qrcode | null) {
  if (!scanner) return;
  try {
    if (scanner.isScanning) {
      await scanner.stop();
    }
  } catch {
    // já parado / nunca chegou a iniciar — ignora
  }
}

export default function ScannerClient() {
  const [status, setStatus] = useState<Status>("starting");
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState("");
  const html5QrcodeRef = useRef<Html5Qrcode | null>(null);
  const detectedRef = useRef(false);

  const codeFormRef = useRef<HTMLFormElement>(null);
  const photoFormRef = useRef<HTMLFormElement>(null);
  const [detectedCode, setDetectedCode] = useState("");
  const [photoDataUrl, setPhotoDataUrl] = useState("");

  const [codeState, codeAction] = useActionState(
    createProdutoFromCode,
    initialState,
  );
  const [photoState, photoAction] = useActionState(
    createProdutoFromPhoto,
    initialState,
  );

  const error = codeState.error || photoState.error;

  useEffect(() => {
    let cancelled = false;
    const scanner = new Html5Qrcode(CONTAINER_ID);
    html5QrcodeRef.current = scanner;

    scanner
      .start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 250, height: 250 } },
        (decodedText) => {
          if (detectedRef.current) return;
          detectedRef.current = true;
          setStatus("processing");
          safeStop(scanner);
          setDetectedCode(decodedText);
        },
        () => {
          // ignora falhas de decodificação por frame (esperado até achar um código)
        },
      )
      .then(() => {
        if (cancelled) {
          // efeito desmontado antes da câmera terminar de iniciar (comum em
          // dev com StrictMode) — encerra a instância órfã.
          safeStop(scanner).then(() => scanner.clear());
          return;
        }
        setStatus((s) => (s === "starting" ? "scanning" : s));
      })
      .catch((err) => {
        if (cancelled) return;
        setStatus("no-camera");
        setCameraError(
          err instanceof Error ? err.message : "Não foi possível acessar a câmera.",
        );
      });

    return () => {
      cancelled = true;
      safeStop(scanner).then(() => scanner.clear());
    };
  }, []);

  useEffect(() => {
    if (detectedCode) codeFormRef.current?.requestSubmit();
  }, [detectedCode]);

  useEffect(() => {
    if (photoDataUrl) photoFormRef.current?.requestSubmit();
  }, [photoDataUrl]);

  function handleTirarFoto() {
    const video = document.querySelector<HTMLVideoElement>(
      `#${CONTAINER_ID} video`,
    );
    if (!video || !video.videoWidth) return;

    const scale = Math.min(1, MAX_PHOTO_WIDTH / video.videoWidth);
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth * scale;
    canvas.height = video.videoHeight * scale;
    canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);

    detectedRef.current = true;
    setStatus("processing");
    safeStop(html5QrcodeRef.current);
    setPhotoDataUrl(canvas.toDataURL("image/jpeg", 0.8));
  }

  function handleManualSubmit(formData: FormData) {
    setStatus("processing");
    codeAction(formData);
  }

  return (
    <div className="mx-auto w-full max-w-lg px-4 py-6 sm:px-8 sm:py-8 lg:py-10">
      <Link
        href="/"
        className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
      >
        ← Voltar
      </Link>
      <h1 className="mb-1 text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 sm:text-2xl">
        Escanear produto
      </h1>
      <p className="mb-6 text-sm text-slate-500 dark:text-slate-400">
        Aponte a câmera para um código de barras/QR, ou tire uma foto do
        produto para a IA identificar automaticamente.
      </p>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-black shadow-sm dark:border-slate-800">
        <div id={CONTAINER_ID} className="aspect-square w-full" />
      </div>

      {status === "scanning" && (
        <p className="mt-3 text-center text-sm text-slate-500 dark:text-slate-400">
          Procurando código de barras ou QR...
        </p>
      )}

      {status === "processing" && (
        <p className="mt-3 text-center text-sm font-medium text-indigo-600 dark:text-indigo-400">
          Identificando produto com IA...
        </p>
      )}

      {status === "no-camera" && (
        <div className="mt-3 rounded-lg border border-amber-100 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300">
          Não foi possível acessar a câmera{cameraError ? `: ${cameraError}` : "."}
          {" "}Você ainda pode digitar o código manualmente abaixo.
        </div>
      )}

      {error && (
        <div className="mt-3 rounded-lg border border-red-100 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400">
          {error}
        </div>
      )}

      <button
        type="button"
        onClick={handleTirarFoto}
        disabled={status === "processing" || status === "no-camera"}
        className="mt-4 w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-500 disabled:opacity-50"
      >
        Tirar foto do produto
      </button>

      <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
        <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
          Ou digite o código manualmente
        </label>
        <form
          action={handleManualSubmit}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            name="code"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            placeholder="Código de barras / QR"
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
          <button
            type="submit"
            disabled={status === "processing" || !manualCode}
            className="shrink-0 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-700 disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
          >
            Usar
          </button>
        </form>
      </div>

      {/* Formulários ocultos usados para disparar as Server Actions automaticamente */}
      <form ref={codeFormRef} action={codeAction} className="hidden">
        <input type="hidden" name="code" value={detectedCode} />
      </form>
      <form ref={photoFormRef} action={photoAction} className="hidden">
        <input type="hidden" name="image" value={photoDataUrl} />
      </form>
    </div>
  );
}
