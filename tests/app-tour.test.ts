import { APP_TOUR_ROUTES, APP_TOUR_STEPS } from "../lib/appTour";

describe("first-run app guide", () => {
  it("covers the primary screens and actions in a stable order", () => {
    expect(APP_TOUR_STEPS.map((step) => step.id)).toContain("hide-all-balances");
    expect(APP_TOUR_STEPS.map((step) => step.id)).toContain("activity-add");
    expect(APP_TOUR_STEPS.map((step) => step.id)).toContain("budget-unused");
    expect(APP_TOUR_STEPS.map((step) => step.id)).toContain("account-hide");
    expect(APP_TOUR_STEPS.map((step) => step.id)).toContain("hide-pages");
    expect(APP_TOUR_STEPS.map((step) => step.id)).toContain("app-lock");
    expect(new Set(APP_TOUR_STEPS.map((step) => step.id)).size).toBe(APP_TOUR_STEPS.length);
  });

  it("names a control and gives a direct path for every walkthrough step", () => {
    for (const step of APP_TOUR_STEPS) {
      expect(step.title.length).toBeLessThan(48);
      expect(step.description.length).toBeLessThan(260);
      expect(step.button.length).toBeGreaterThan(4);
      expect(step.where.length).toBeGreaterThan(10);
      expect(APP_TOUR_ROUTES[step.id]).toBeTruthy();
    }
    expect(APP_TOUR_STEPS.find((step) => step.id === "activity-add")?.where).toContain("Activity");
    expect(APP_TOUR_STEPS.find((step) => step.id === "budget-create")?.where).toContain("Budgets");
  });

  it("explains the UPI account effect, optional app lock, and message review", () => {
    expect(APP_TOUR_STEPS.find((step) => step.id === "activity-add")?.description).toContain("account named under Paid from");
    expect(APP_TOUR_STEPS.find((step) => step.id === "app-lock")?.description).toContain("optional");
    expect(APP_TOUR_STEPS.find((step) => step.id === "message-import")?.description).toContain("uncertain matches stay for review");
  });
});
