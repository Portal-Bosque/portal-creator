import type { NextConfig } from "next";

// cacheComponents queda apagado a propósito por ahora: casi todas las pantallas
// dependen de la sesión del chico. Se puede prender más adelante (ver docs/arquitectura.md).
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
