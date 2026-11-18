import { resolveAuthRouteIdentity } from "@/lib/authPrefill";

describe("resolveAuthRouteIdentity", () => {
  it("keeps an invalid email prefill in the email field", () => {
    expect(resolveAuthRouteIdentity("email", "invalid-email")).toEqual({
      type: "email",
      email: "invalid-email",
      phone: "",
    });
  });

  it("keeps a phone prefill in the phone field", () => {
    expect(resolveAuthRouteIdentity("phone", "+919876543210")).toEqual({
      type: "phone",
      email: "",
      phone: "+919876543210",
    });
  });

  it("defaults untyped routes to email without guessing from the value", () => {
    expect(resolveAuthRouteIdentity(undefined, "not-an-email")).toEqual({
      type: "email",
      email: "not-an-email",
      phone: "",
    });
  });

  it("starts a direct route with empty fields", () => {
    expect(resolveAuthRouteIdentity(undefined, undefined)).toEqual({
      type: "email",
      email: "",
      phone: "",
    });
  });
});
