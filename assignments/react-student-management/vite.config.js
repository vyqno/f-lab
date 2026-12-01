import { defineConfig } from "vite";
export default defineConfig({
  base: "./",
  test: {
    environment: "jsdom",
    environmentOptions: { jsdom: { url: "http://localhost/" } },
    setupFiles: "./src/test/setup.js",
  },
});
