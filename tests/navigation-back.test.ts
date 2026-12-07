import { resolveBackFallbackRoute, safeGoBack } from "@/lib/navigationBack";
import { router } from "expo-router";

jest.mock("expo-router", () => ({
  router: {
    canGoBack: jest.fn(),
    back: jest.fn(),
    replace: jest.fn(),
  },
}));

describe("Android 16 navigation & back safety", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("navigates back when router.canGoBack() returns true (e.g. Alerts)", () => {
    (router.canGoBack as jest.Mock).mockReturnValue(true);
    safeGoBack("/(tabs)/home");
    expect(router.back).toHaveBeenCalledTimes(1);
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("falls back cleanly when stack cannot go back", () => {
    (router.canGoBack as jest.Mock).mockReturnValue(false);
    safeGoBack("/finance-more");
    expect(router.back).not.toHaveBeenCalled();
    expect(router.replace).toHaveBeenCalledWith("/finance-more");
  });

  it("maps More sub-destinations to /finance-more and root routes to null", () => {
    expect(resolveBackFallbackRoute("/alerts")).toBe("/finance-more");
    expect(resolveBackFallbackRoute("/sms-tracker")).toBe("/finance-more");
    expect(resolveBackFallbackRoute("/auth/login")).toBe("/auth");
    expect(resolveBackFallbackRoute("/(tabs)/home")).toBeNull();
    expect(resolveBackFallbackRoute("/auth")).toBeNull();
  });
});
