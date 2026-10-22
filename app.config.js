module.exports = {
  name: "Finance OS",
  slug: "finance-os",
  version: "0.1.0",
  newArchEnabled: true,
  scheme: "financeos",

  android: {
    package: "com.personal.financeos"
  },

  ios: {
    bundleIdentifier: "com.personal.financeos"
  },

  web: {
    bundler: "metro",
    output: "single"
  },

  plugins: [
    "expo-router",
    "expo-background-task"
  ],

  extra: {
    eas: {
      projectId: "626dce8c-5bb2-4235-b9d6-e64cbcb51cfd"
    }
  }
};
