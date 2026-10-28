import eslint from "@eslint/js";

export default [
  {
    ignores: [
      "node_modules/**",
      ".expo/**",
      "dist/**",
      "dist-web/**",
      "build/**",
      "android/**"
    ]
  },

  eslint.configs.recommended,

  {
    files: [
      "app.config.js",
      "scripts/**/*.mjs",
      "jest.setup.js"
    ],
    languageOptions: {
      globals: {
        console: "readonly",
        process: "readonly",
        module: "readonly"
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
