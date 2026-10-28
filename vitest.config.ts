import { fileURLToPath } from "node:url";

import { loadEnvFile } from "node:process";
import { defineConfig } from "vitest/config";

// Pick up DATABASE_URL and friends from .env for local runs. CI sets them in
// the workflow instead, and has no .env.
try {
  loadEnvFile(".env");
} catch {
  // No .env: fine.
}

const alias = { "@": fileURLToPath(new URL("./src", import.meta.url)) };

export default defineConfig({
  test: {
    projects: [
      {
        resolve: { alias },
        test: {
          name: "unit",
          include: ["tests/unit/**/*.test.ts"],
          environment: "node",
        },
      },
      {
        resolve: { alias },
        test: {
          name: "integration",
          include: ["tests/integration/**/*.test.ts"],
          environment: "node",
          // Every file shares one database; run them one at a time.
          fileParallelism: false,
          testTimeout: 30_000,
        },
      },
    ],
  },
});
