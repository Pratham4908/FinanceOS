import { getQuickActionRoute } from "@/lib/quickActions";

describe("quick action routes", () => {
  it("opens the expense form", () => {
    expect(getQuickActionRoute("expense")).toEqual({
      pathname: "/(tabs)/transactions",
      params: { quickAction: "expense" },
    });
  });

  it("opens the income form", () => {
    expect(getQuickActionRoute("income")).toEqual({
      pathname: "/(tabs)/transactions",
      params: { quickAction: "income" },
    });
  });

  it("opens the transfer form", () => {
    expect(getQuickActionRoute("transfer")).toEqual({
      pathname: "/(tabs)/home",
      params: { quickAction: "transfer" },
    });
  });

  it.each([
    ["voice", "/voice"],
    ["sms", "/sms-tracker"],
    ["ai", "/copilot"],
  ] as const)("routes %s to %s", (action, route) => {
    expect(getQuickActionRoute(action)).toBe(route);
  });
});
