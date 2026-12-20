module.exports = {
  name: "Finance OS",
  slug: "finance-os",
  version: "2.0.0",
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
    versionCode: 2040,
    permissions: [
      "android.permission.RECEIVE_SMS",
      "android.permission.RECORD_AUDIO",
      "android.permission.FOREGROUND_SERVICE",
      "android.permission.FOREGROUND_SERVICE_MICROPHONE",
      "android.permission.POST_NOTIFICATIONS",
      "android.permission.RECEIVE_BOOT_COMPLETED",
      "android.permission.REQUEST_INSTALL_PACKAGES"
    ],
    adaptiveIcon: {
      foregroundImage: "./assets/financeos-adaptive.png",
      backgroundColor: "#0A0E17"
    }
  },

  ios: {
    bundleIdentifier: "com.personal.financeos",
    buildNumber: "2040",
    icon: "./assets/financeos-icon.png",
    infoPlist: {
      NSMicrophoneUsageDescription: "Allow FinanceOS to use your microphone to dictate and log transactions by voice.",
      NSSpeechRecognitionUsageDescription: "Allow FinanceOS to transcribe your spoken expenses, transfers, and income locally."
    }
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
