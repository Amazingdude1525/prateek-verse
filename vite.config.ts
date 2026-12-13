import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        portfolio: path.resolve(__dirname, "index.html"),
        blogs: path.resolve(__dirname, "blogs/index.html"),
        intellectualProperty: path.resolve(__dirname, "intellectual-property/index.html"),
        privacy: path.resolve(__dirname, "privacy/index.html"),
      },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
