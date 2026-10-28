import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import prettier from "eslint-config-prettier/flat";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Last, so it switches off every stylistic rule Prettier owns.
  prettier,
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Build and test output.
    "dist/**",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
    // Template tooling: Python and shell, linted by skills-ci.yml.
    ".claude/**",
  ]),
]);

export default eslintConfig;
