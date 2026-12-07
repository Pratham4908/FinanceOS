module.exports = {
  name: "Finance OS",
  slug: "finance-os",
  version: "0.1.0",
  newArchEnabled: true,
  scheme: "financeos",
  icon: "./assets/financeos-icon.png",

  splash: {
    image: "./assets/financeos-splash.png",
    resizeMode: "contain",
    backgroundColor: "#0A0E17"
  },

  android: {
    package: "com.personal.financeos",
    versionCode: 2034,
    permissions: ["android.permission.RECEIVE_SMS"],
    adaptiveIcon: {
      foregroundImage: "./assets/financeos-adaptive.png",
      backgroundColor: "#0A0E17"
    }
  },

  ios: {
    bundleIdentifier: "com.personal.financeos",
    icon: "./assets/financeos-icon.png"
  },

  web: {
    bundler: "metro",
    output: "single",
    favicon: "./assets/financeos-icon.png"
  },

  plugins: [
    "expo-router",
    "expo-background-task",
    ["expo-local-authentication", { faceIDPermission: "Allow FinanceOS to use Face ID to protect your financial records." }]
  ],

  extra: {
    eas: {
      projectId: "626dce8c-5bb2-4235-b9d6-e64cbcb51cfd"
    }
  }
};
