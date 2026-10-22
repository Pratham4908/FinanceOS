import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import { Platform } from "react-native";

const url =
  process.env.EXPO_PUBLIC_SUPABASE_URL ||
  "https://amrdtpeawuyrkvgorvfo.supabase.co";
const key =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
  "sb_publishable_UZcwbRleJu7-DPJl-UwcAg_8v_K7xYx";

export const supabase = url && key
  ? createClient(url, key, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: Platform.OS === "web",
      },
    })
  : null;

export function isSupabaseConfigured() {
  return !!supabase;
}
