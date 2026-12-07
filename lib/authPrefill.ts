export type AuthIdentityType = "email" | "phone";

export function resolveAuthRouteIdentity(
  typeParam: string | undefined,
  prefill: string | undefined
): { type: AuthIdentityType; email: string; phone: string } {
  const type: AuthIdentityType = typeParam === "phone" ? "phone" : "email";
  const value = prefill ?? "";

  return type === "phone"
    ? { type, email: "", phone: value }
    : { type, email: value, phone: "" };
}
