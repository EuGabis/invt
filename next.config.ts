import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // Fotos capturadas pela câmera para identificação via IA podem passar
      // do limite padrão (1mb) do body de Server Actions.
      bodySizeLimit: "6mb",
    },
  },
};

export default nextConfig;
