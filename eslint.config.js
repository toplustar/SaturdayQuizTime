// @ts-check
import tseslint from "typescript-eslint";
import config from "./eslint.preset.js";

export default tseslint.config(
  ...config,
  {
    ignores: ["netlify/functions/**", "supabase/**"],
  },
  {
    files: ["scripts/**"],
    rules: {
      "no-console": "off",
    },
  }
);
