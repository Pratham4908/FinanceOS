import { Platform } from "react-native";

export async function pickTextFile(): Promise<string | null> {
  try {
    const DocumentPicker = require("expo-document-picker");
    const result = await DocumentPicker.getDocumentAsync({
      type: ["text/csv", "application/json", "text/plain"],
      copyToCacheDirectory: true,
    });
    if (result.canceled) return null;
    const asset = result.assets?.[0];
    if (!asset?.uri && !asset?.file) return null;
    if (asset.file && typeof asset.file.text === "function") {
      return await asset.file.text();
    }
    const response = await fetch(asset.uri);
    return await response.text();
  } catch {
    return null;
  }
}

export async function shareTextFile(
  filename: string,
  text: string,
  mime = "text/plain"
): Promise<boolean> {
  try {
    if (Platform.OS === "web" && typeof document !== "undefined" && typeof Blob !== "undefined") {
      const blob = new Blob([text], { type: `${mime};charset=utf-8` });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      anchor.style.display = "none";
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return true;
    }

    const FileSystem = require("expo-file-system");
    const Sharing = require("expo-sharing");
    const baseDir = FileSystem.cacheDirectory || FileSystem.documentDirectory;
    if (!baseDir) return false;
    const uri = `${baseDir}${filename}`;
    await FileSystem.writeAsStringAsync(uri, text, {
      encoding: FileSystem.EncodingType?.UTF8 ?? "utf8",
    });
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, { mimeType: mime });
      return true;
    }
    return false;
  } catch {
    return false;
  }
}
