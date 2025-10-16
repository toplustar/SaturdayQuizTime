/** @type {import('prettier').Config} */
export default {
  semi: true,
  tabWidth: 2,
  trailingComma: "es5",
  // https://github.com/simonhaenisch/prettier-plugin-organize-imports?tab=readme-ov-file#skip-destructive-code-actions
  organizeImportsSkipDestructiveCodeActions: true,

  plugins: [
    "prettier-plugin-astro",
    "prettier-plugin-tailwindcss",
    "prettier-plugin-organize-imports",
  ],
  overrides: [{ files: "*.astro", options: { parser: "astro" } }],
};
