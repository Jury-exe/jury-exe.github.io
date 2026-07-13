import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const workerUrl = env.VITE_WORKER_URL || "http://localhost:8787";

  return {
    plugins: [react()],
    server: {
      proxy: {
        "/worker": {
          target: workerUrl,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/worker/, ""),
        },
      },
    },
  };
});
