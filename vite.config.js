import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/three")) {
            return "vendor-three";
          }
          if (id.includes("/src/data/books/")) {
            return "books-data";
          }
          if (id.includes("/src/services/three-")) {
            return "three-engines";
          }
        }
      }
    }
  },
  test: {
    environment: "node"
  }
});
