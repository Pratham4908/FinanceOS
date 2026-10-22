import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const secureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY
};

/** Supabase auth storage backed by the OS keychain/keystore on mobile. */
export const secureAuthStorage = {
  async getItem(key: string): Promise<string | null> {
    if (Platform.OS === "web") return AsyncStorage.getItem(key);

    const secureValue = await SecureStore.getItemAsync(key, secureStoreOptions);
    if (secureValue !== null) return secureValue;

    // Migrate a previous AsyncStorage session only after it has been
    // written successfully to secure storage. Fail closed on any error.
    const legacyValue = await AsyncStorage.getItem(key);
    if (legacyValue === null) return null;
    await SecureStore.setItemAsync(key, legacyValue, secureStoreOptions);
    await AsyncStorage.removeItem(key);
    return legacyValue;
  },

  async setItem(key: string, value: string): Promise<void> {
    if (Platform.OS === "web") {
      await AsyncStorage.setItem(key, value);
      return;
    }
    await SecureStore.setItemAsync(key, value, secureStoreOptions);
    await AsyncStorage.removeItem(key);
  },

  async removeItem(key: string): Promise<void> {
    if (Platform.OS !== "web") {
      await SecureStore.deleteItemAsync(key, secureStoreOptions);
    }
    await AsyncStorage.removeItem(key);
  }
};
