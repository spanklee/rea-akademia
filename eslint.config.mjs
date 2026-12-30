import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// ESLint (flat config) по препоръката на Next.js 16: core-web-vitals + TypeScript правила.
const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([".next/**", "out/**", "pub/**", "build/**", "next-env.d.ts", "scripts/**"]),
]);

export default eslintConfig;
