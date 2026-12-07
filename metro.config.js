const path = require("node:path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
const queryStringCompat = path.resolve(__dirname, "lib/query-string-compat.js");

config.resolver.resolveRequest = (context, moduleName, platform) => {
  const resolvedModule = moduleName === "query-string" ? queryStringCompat : moduleName;
  return context.resolveRequest(context, resolvedModule, platform);
};

module.exports = config;
