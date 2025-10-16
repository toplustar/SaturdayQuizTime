import eslint from "@eslint/js";
import eslintConfigPrettier from "eslint-config-prettier";
import eslintPluginAstro from "eslint-plugin-astro";
import pluginVue from "eslint-plugin-vue";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    extends: [eslint.configs.recommended],
    rules: {
      "no-undef": "off", // https://eslint.org/docs/latest/rules/no-undef#handled_by_typescript,
      "object-shorthand": ["error", "always"],
      "no-useless-rename": "error",
      "no-duplicate-imports": "error",
      "no-self-compare": "error",
      "no-template-curly-in-string": "error",
      curly: "error",
      "default-case-last": "error",
      "dot-notation": "error",
      eqeqeq: "error",
      "no-var": "error",
      "no-console": "error",
    },
  },
  {
    extends: [tseslint.configs.strict, tseslint.configs.stylistic],
    rules: {
      "@typescript-eslint/array-type": [
        "error",
        { default: "generic", readonly: "generic" },
      ],
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/triple-slash-reference": "off",
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          args: "all",
          argsIgnorePattern: "^_",
          caughtErrors: "all",
          caughtErrorsIgnorePattern: "^_",
          destructuredArrayIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          ignoreRestSiblings: true,
        },
      ],
      "@typescript-eslint/no-non-null-assertion": "off",
      "@typescript-eslint/naming-convention": [
        "error",
        {
          selector: "default",
          format: ["snake_case"],
          trailingUnderscore: "forbid",
        },
        {
          selector: "import",
          format: null,
        },
        {
          selector: "variableLike",
          format: ["snake_case", "UPPER_CASE"],
          leadingUnderscore: "allow",
        },
        {
          selector: "typeLike",
          format: ["PascalCase"],
        },
        {
          selector: [
            "classProperty",
            "objectLiteralProperty",
            "typeProperty",
            "classMethod",
            "objectLiteralMethod",
            "typeMethod",
            "accessor",
            "enumMember",
          ],
          format: null,
          modifiers: ["requiresQuotes"],
        },
        {
          selector: "variable",
          modifiers: ["destructured"],
          format: null,
        },
        {
          selector: [
            "objectLiteralProperty",
            "objectLiteralMethod",
            "parameter",
          ],
          format: null,
        },
      ],
    },
  },
  {
    extends: [pluginVue.configs["flat/recommended"]],
    rules: {
      "vue/multi-word-component-names": "off",
      "vue/prop-name-casing": ["error", "snake_case"],
      "vue/no-v-html": "off",
      "vue/v-bind-style": [
        "warn",
        "shorthand",
        {
          sameNameShorthand: "always",
        },
      ],
      "vue/require-default-prop": "off",
    },
    files: ["**/*.vue"],
    languageOptions: {
      parserOptions: {
        parser: "@typescript-eslint/parser",
      },
    },
  },
  eslintPluginAstro.configs.recommended,
  eslintPluginAstro.configs["flat/jsx-a11y-recommended"],
  eslintConfigPrettier,
  {
    ignores: [".astro/**", ".netlify/**", "dist/**", "public/**"],
  }
);
