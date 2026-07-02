"use client";

import dynamic from "next/dynamic";

const ScannerClient = dynamic(() => import("./scanner-client"), {
  ssr: false,
});

export default function ScannerLoader() {
  return <ScannerClient />;
}
