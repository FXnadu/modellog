import { defineConfig } from "astro/config";

// 纯静态输出：构建产物在 dist/，可直接托管到任意静态站点服务
export default defineConfig({
  site: "https://www.modellog.cn",
  output: "static",
  trailingSlash: "always",
  // 关掉 dev 模式下页面底部悬浮的开发工具栏（Astro Dev Toolbar）
  devToolbar: { enabled: false },
  build: {
    format: "directory",
  },
});
