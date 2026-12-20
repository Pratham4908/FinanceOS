import { supabase } from "./supabase";
import { useFinanceStore } from "./store";
import { Platform } from "react-native";

export function normalizePhone(input: string): string {
  const cleaned = input.trim();
  const digits = cleaned.replace(/[^0-9]/g, "");
  if (cleaned.startsWith("+")) return `+${digits}`;
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return `+${digits}`;
  return `+${digits}`;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function validatePasswordStrength(password: string): string | null {
  if (!password || password.length < 8) {
    return "Password must be at least 8 characters long.";
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return "Include at least one letter and one number in your password.";
  }
  return null;
}

export function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/[^0-9]/g, "");
  return digits.length >= 10 && digits.length <= 15;
}

export function isUserNotFoundError(err: any): boolean {
  const msg = (err?.message || err?.msg || "").toLowerCase();
  const code = (err?.error_code || err?.code || "").toString().toLowerCase();
  return (
    code === "invalid_credentials" ||
    code === "user_not_found" ||
    msg.includes("invalid login credentials") ||
    msg.includes("user not found") ||
    msg.includes("no user")
  );
}

export function isUserAlreadyExistsError(err: any): boolean {
  const msg = (err?.message || err?.msg || "").toLowerCase();
  return (
    msg.includes("already registered") ||
    msg.includes("already exists") ||
    msg.includes("user already") ||
    msg.includes("duplicate key")
  );
}

export function formatAuthError(err: any): string {
  if (isUserNotFoundError(err)) {
    return "No account exists with this credential, or the password was incorrect.";
  }
  if (isUserAlreadyExistsError(err)) {
    return "An account with this email/phone number already exists. Please sign in instead.";
  }
  return err?.message || err?.msg || "An unexpected error occurred. Please try again.";
}

export async function signInWithEmail(email: string, password: string) {
  if (!supabase) throw new Error("Supabase is not configured.");
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error) throw error;
  return data;
}

export async function signInWithPhone(phone: string, password: string) {
  if (!supabase) throw new Error("Supabase is not configured.");
  const formattedPhone = normalizePhone(phone);
  const { data, error } = await supabase.auth.signInWithPassword({
    phone: formattedPhone,
    password,
  });
  if (error) throw error;
  return data;
}

export async function sendLoginOtp(identifier: { email?: string; phone?: string }) {
  if (!supabase) throw new Error("Supabase is not configured.");

  if (identifier.email) {
    const { data, error } = await supabase.auth.signInWithOtp({
      email: identifier.email.trim().toLowerCase(),
      options: { shouldCreateUser: false },
    });
    if (error) throw error;
    return data;
  }

  if (identifier.phone) {
    const phone = normalizePhone(identifier.phone);
    const { data, error } = await supabase.auth.signInWithOtp({
      phone,
      options: { shouldCreateUser: false },
    });
    if (error) throw error;
    return data;
  }

  throw new Error("Please provide either an email or phone number.");
}

export async function verifyLoginOtp(params: {
  email?: string;
  phone?: string;
  token: string;
}) {
  if (!supabase) throw new Error("Supabase is not configured.");
  const token = params.token.trim();

  if (params.email) {
    const { data, error } = await supabase.auth.verifyOtp({
      email: params.email.trim().toLowerCase(),
      token,
      type: "email",
    });
    if (error) throw error;
    return data;
  }

  if (params.phone) {
    const phone = normalizePhone(params.phone);
    const { data, error } = await supabase.auth.verifyOtp({
      phone,
      token,
      type: "sms",
    });
    if (error) throw error;
    return data;
  }

  throw new Error("Missing verification target.");
}

export async function signUpWithEmail(params: {
  email: string;
  password: string;
  phone?: string;
}) {
  if (!supabase) throw new Error("Supabase is not configured.");
  const { data, error } = await supabase.auth.signUp({
    email: params.email.trim().toLowerCase(),
    password: params.password,
    options: {
      data: {
        phone: params.phone ? normalizePhone(params.phone) : undefined,
      },
    },
  });
  if (error) throw error;
  return data;
}

export async function signUpWithPhone(params: {
  phone: string;
  password: string;
  email?: string;
}) {
  if (!supabase) throw new Error("Supabase is not configured.");
  const formattedPhone = normalizePhone(params.phone);
  const { data, error } = await supabase.auth.signUp({
    phone: formattedPhone,
    password: params.password,
    options: {
      data: {
        email: params.email ? params.email.trim().toLowerCase() : undefined,
      },
    },
  });
  if (error) throw error;
  return data;
}

export async function sendSignupOtp(params: { email?: string; phone?: string }) {
  if (!supabase) throw new Error("Supabase is not configured.");

  if (params.email) {
    const { data, error } = await supabase.auth.signInWithOtp({
      email: params.email.trim().toLowerCase(),
      options: { shouldCreateUser: true },
    });
    if (error) throw error;
    return data;
  }

  if (params.phone) {
    const phone = normalizePhone(params.phone);
    const { data, error } = await supabase.auth.signInWithOtp({
      phone,
      options: { shouldCreateUser: true },
    });
    if (error) throw error;
    return data;
  }

  throw new Error("Provide email or phone to receive verification code.");
}

export async function verifySignupOtp(params: {
  email?: string;
  phone?: string;
  token: string;
}) {
  if (!supabase) throw new Error("Supabase is not configured.");
  const token = params.token.trim();

  if (params.email) {
    const cleanEmail = params.email.trim().toLowerCase();
    const { data, error } = await supabase.auth.verifyOtp({
      email: cleanEmail,
      token,
      type: "signup",
    });
    if (!error) return data;
    // Fallback for projects configured to deliver signup OTP via magiclink/email OTP
    const retry = await supabase.auth.verifyOtp({
      email: cleanEmail,
      token,
      type: "email",
    });
    if (retry.error) throw retry.error;
    return retry.data;
  }

  if (params.phone) {
    const phone = normalizePhone(params.phone);
    const { data, error } = await supabase.auth.verifyOtp({
      phone,
      token,
      type: "sms",
    });
    if (error) throw error;
    return data;
  }

  throw new Error("Missing verification target.");
}

export async function sendPasswordReset(email: string) {
  if (!supabase) throw new Error("Supabase is not configured.");
  const trimmed = email.trim().toLowerCase();

  // Dynamic redirect determination for web vs mobile app
  const envRedirect = (process.env.EXPO_PUBLIC_AUTH_REDIRECT_URL || "").trim();
  let redirectTo: string;
  if (Platform.OS === "web" && typeof window !== "undefined" && window.location?.origin) {
    redirectTo = `${window.location.origin}/auth/reset-password`;
  } else if (envRedirect) {
    redirectTo = envRedirect.replace(/\/auth\/reset\/?$/, "/auth/reset-password");
  } else {
    redirectTo = "https://financeos-rust.vercel.app/auth/reset-password";
  }

  const { error } = await supabase.auth.resetPasswordForEmail(trimmed, {
    redirectTo,
  });
  if (error) throw error;
}

export async function verifyPasswordResetWithOtp(params: {
  email: string;
  token: string;
  newPassword: string;
}) {
  if (!supabase) throw new Error("Supabase is not configured.");
  const email = params.email.trim().toLowerCase();
  const token = params.token.trim();

  // 1. Verify the 6-digit recovery OTP
  const { error } = await supabase.auth.verifyOtp({
    email,
    token,
    type: "recovery",
  });
  if (error) throw error;

  // 2. Set the new master password
  const { data: updateData, error: updateError } = await supabase.auth.updateUser({
    password: params.newPassword,
  });
  if (updateError) throw updateError;

  return updateData;
}

export async function signOut() {
  useFinanceStore.getState().clearUserData();
  if (!supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}
