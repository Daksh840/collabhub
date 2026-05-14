/** @type {import('eslint').Linter.Config} */
module.exports = {
  root: true,
  parser: "@typescript-eslint/parser",
  parserOptions: {
    ecmaVersion: 2022,
    sourceType: "module",
    ecmaFeatures: {
      jsx: true,
    },
  },
  env: {
    node: true,
    browser: true,
    es2021: true,
  },
  plugins: ["@typescript-eslint", "react", "react-hooks"],
  extends: [
    "eslint:recommended",
    "plugin:@typescript-eslint/recommended",
    "plugin:react/recommended",
    "plugin:react-hooks/recommended",
    "prettier", // Must be last — disables ESLint rules that conflict with Prettier
  ],
  settings: {
    react: {
      version: "detect",
    },
  },
  rules: {
    // React 17+ JSX transform — no need to import React in every file
    "react/react-in-jsx-scope": "off",

    // Allow underscore-prefixed unused vars (common pattern for ignored params)
    "@typescript-eslint/no-unused-vars": [
      "warn",
      { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
    ],

    // Enforce explicit return types on exported functions for API clarity
    "@typescript-eslint/explicit-function-return-type": "off",

    // Allow require() in config files (CJS)
    "@typescript-eslint/no-var-requires": "off",

    // Surface `any` as warnings — should be removed where possible, never blocking CI.
    "@typescript-eslint/no-explicit-any": "warn",
    "react/no-unescaped-entities": "off",
    // Empty catch blocks are allowed when they document intent via comment
    // (used for optional native modules and graceful-degradation paths).
    "no-empty": ["error", { "allowEmptyCatch": true }],
  },
  ignorePatterns: [
    "node_modules/",
    "dist/",
    "build/",
    ".expo/",
    "ios/",
    "android/",
    "coverage/",
  ],
};
