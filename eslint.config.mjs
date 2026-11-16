import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTypescript,
  {
    rules: {
      // These effects initiate async I/O or synchronize deliberately-local UI
      // state. The experimental rule reports those valid patterns wholesale.
      "react-hooks/set-state-in-effect": "off",
      // The font stylesheet is defined once in the App Router root layout,
      // despite this legacy Pages Router rule reporting otherwise.
      "@next/next/no-page-custom-font": "off",
      // A leading underscore marks a parameter that is required by a signature but unused.
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
    },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "drizzle/meta/**",
  ]),
]);
