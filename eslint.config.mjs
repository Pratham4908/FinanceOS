import eslint from "@eslint/js";

export default [
  {
    ignores: [
      "node_modules/**",
      ".expo/**",
      "dist/**",
      "dist-web/**",
      "dist-web-*/**",
      "build/**",
      "android/**"
    ]
  },

  eslint.configs.recommended,

  {
    files: [
      "app.config.js",
      "metro.config.js",
      "lib/query-string-compat.js",
      "scripts/**/*.mjs",
      "jest.setup.js"
    ],
    languageOptions: {
      globals: {
        console: "readonly",
        process: "readonly",
        module: "readonly",
        require: "readonly",
        __dirname: "readonly"
      }
    }
  },

  {
    files: ["jest.setup.js"],
    languageOptions: {
      globals: {
        jest: "readonly",
        global: "readonly",
        require: "readonly",
        globalThis: "readonly"
      }
    }
  }
];
