import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Design-handoff bundle is reference-only — intentionally references
    // undefined symbols and uses pre-Next-16 idioms. Not linted.
    "design_handoff_floci_ui/**",
  ]),
  {
    // New strict rules introduced with the React 19 / Next.js 16 react-hooks
    // plugin v6. Several catch idioms we use deliberately (setState on
    // hydration from localStorage, ref mirroring for animation diffing).
    // Surface them as warnings — useful for review, not blocking CI — until
    // we refactor or upstream consensus settles.
    rules: {
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/static-components": "warn",
      "react-hooks/refs": "warn",
      "react-hooks/purity": "warn",
      "react-hooks/immutability": "warn",
      "react/no-unescaped-entities": "warn",
    },
  },
]);

export default eslintConfig;
