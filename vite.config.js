import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const devWorkerUrl = env.VITE_DEV_WORKER_URL || "http://localhost:8787";

  return {
    plugins: [react()],
    server: {
      proxy: {
        "/worker": {
          target: devWorkerUrl,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/worker/, ""),
        },
      },
    },
  };
});
