export type QuickAction = "expense" | "income" | "transfer" | "voice" | "sms" | "ai";

export interface QuickActionRoute {
  pathname: string;
  params?: { quickAction: "expense" | "income" | "transfer" };
}

export function getQuickActionRoute(action: QuickAction): QuickActionRoute | string {
  if (action === "expense" || action === "income") {
    return {
      pathname: "/(tabs)/transactions",
      params: { quickAction: action },
    };
  }

  if (action === "transfer") {
    return {
      pathname: "/(tabs)/home",
      params: { quickAction: action },
    };
  }

  if (action === "voice") return "/voice";
  return action === "sms" ? "/sms-tracker" : "/copilot";
}
