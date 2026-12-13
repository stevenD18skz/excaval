import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Legibilidad (DISENO.md §8): nada de letra < 13px ni gris claro para información.
// Usa los tokens text-hero/title/figure/section/body/field/meta/label/nav.
const TINY_TEXT = String.raw`/((^|\s|:)(text-\[(\d|1[0-2])(\.\d+)?px\]|text-xs)(\/\S+)?|(^|\s)([\w-]+:)*(?<!placeholder:)(?<!disabled:)text-text-4)(\s|$)/`;
const MSG =
  "Legibilidad (DISENO.md): no uses letra < 13px, text-xs ni text-text-4 para información. Usa text-label (14px) o mayor; text-text-4 solo para placeholder/deshabilitado.";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/app/**/*.tsx", "src/components/{features,layout,shared}/**/*.tsx"],
    rules: {
      "no-restricted-syntax": [
        "error",
        // Solo clases (className="…" o dentro de cn(…)), no textos visibles.
        { selector: `JSXAttribute[name.name='className'] Literal[value=${TINY_TEXT}]`, message: MSG },
        { selector: `JSXAttribute[name.name='className'] TemplateElement[value.raw=${TINY_TEXT}]`, message: MSG },
        { selector: `CallExpression[callee.name='cn'] Literal[value=${TINY_TEXT}]`, message: MSG },
        { selector: `CallExpression[callee.name='cn'] TemplateElement[value.raw=${TINY_TEXT}]`, message: MSG },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Edge Functions de Supabase: corren en Deno, no en Next.
    "supabase/functions/**",
    // Service worker: JavaScript plano del navegador.
    "public/sw.js",
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Design handoff reference bundle — prototype code, not part of the app.
    "design_handoff_excavla/**",
  ]),
]);

export default eslintConfig;
