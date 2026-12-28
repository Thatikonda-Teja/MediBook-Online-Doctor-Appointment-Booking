import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";

export default defineConfig(({ mode }) => {
  const { PORT } = loadEnv(mode, process.cwd(), "");
  const configuredPort = Number(PORT);

  return {
    plugins: [react(), tailwindcss()],
    server: {
      port:
        Number.isSafeInteger(configuredPort) && configuredPort > 0
          ? configuredPort
          : 5173,
      strictPort: true,
    },
    test: {
      environment: "jsdom",
      setupFiles: ["./tests/setup.ts"],
      include: ["tests/**/*.test.{ts,tsx}"],
      clearMocks: true,
      restoreMocks: true,
    },
  };
});
