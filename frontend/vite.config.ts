import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      "/api": "http://localhost:8080",
      "/actuator": "http://localhost:8080",
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes("node_modules/three") ||
            id.includes("node_modules/@react-three") ||
            id.includes("node_modules/three-stdlib") ||
            id.includes("node_modules/troika-")
          ) {
            return "three-vendor";
          }
          if (
            id.includes("node_modules/react") ||
            id.includes("node_modules/react-dom") ||
            id.includes("node_modules/react-router") ||
            id.includes("node_modules/scheduler") ||
            id.includes("node_modules/framer-motion") ||
            id.includes("node_modules/motion-")
          ) {
            return "react-vendor";
          }
          if (id.includes("gymflowFullCatalog") || id.includes("gymflowImportedLibrary")) {
            return "atlas-data";
          }
          if (id.includes("LocaleContext")) {
            return "i18n-dict";
          }
        },
      },
    },
  },
});
