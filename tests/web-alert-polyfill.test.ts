import { describe, it, expect, beforeEach, jest } from "@jest/globals";
import {
  dispatchWebAlert,
  registerWebAlertListener,
  WebAlertPayload,
} from "../lib/webAlertPolyfill";

describe("Web Alert Polyfill & Dialog Dispatcher", () => {
  beforeEach(() => {
    registerWebAlertListener(null);
  });

  it("routes alert calls to the mounted WebAlertHost listener", () => {
    const received: WebAlertPayload[] = [];
    registerWebAlertListener((payload) => received.push(payload));

    const onDelete = jest.fn();
    dispatchWebAlert("Delete budget?", "Food · ₹8,000 monthly", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: onDelete },
    ]);

    expect(received.length).toBe(1);
    expect(received[0].title).toBe("Delete budget?");
    expect(received[0].buttons?.length).toBe(2);

    // Simulate clicking Delete
    received[0].buttons?.[1].onPress?.();
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it("handles single-button informational alerts cleanly", () => {
    const received: WebAlertPayload[] = [];
    registerWebAlertListener((payload) => received.push(payload));

    dispatchWebAlert("Invalid Amount", "Please enter a valid positive amount.");
    expect(received.length).toBe(1);
    expect(received[0].title).toBe("Invalid Amount");
    expect(received[0].message).toBe("Please enter a valid positive amount.");
  });
});

