import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Expose REACT_APP_* env vars to the client (in addition to VITE_*)
export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
  envPrefix: ["REACT_APP_", "VITE_"],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    host: "0.0.0.0",
    port: parseInt(process.env.PORT) || 3000,
    strictPort: true,
    allowedHosts: true,
    hmr: mode === "development" ? {
      clientPort: 443,
      protocol: "wss",
    } : false,
  },
  preview: {
    host: "0.0.0.0",
    port: parseInt(process.env.PORT) || 3000,  // ← this is what Railway uses
    strictPort: true,
  },
  build: {
    outDir: "build",
    sourcemap: false,
  },
}));