import { defineConfig } from "astro/config";

// 纯静态输出：构建产物在 dist/，可直接托管到任意静态站点服务
export default defineConfig({
  site: "https://modellog.pages.dev",
  output: "static",
  trailingSlash: "always",
  build: {
    format: "directory",
  },
});
