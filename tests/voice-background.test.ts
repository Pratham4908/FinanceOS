import { beforeEach, describe, expect, it } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { resetCachedSecureLedgerKeyForTests } from "../lib/secureLedgerStorage";
import {
  deleteVoiceListeningSchedule,
  getAndroidBackgroundMicPolicySummary,
  getVoiceListeningSchedules,
  isScheduleActiveAt,
  toggleVoiceListeningSchedule,
  upsertVoiceListeningSchedule,
  validateListeningSchedule,
} from "../lib/voiceSchedule";

describe("FinanceOS 2.0 Background Voice Schedules", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    resetCachedSecureLedgerKeyForTests();
  });

  it("validates schedule windows properly", () => {
    expect(
      validateListeningSchedule({
        label: "",
        startHour: 8,
        startMinute: 0,
        endHour: 13,
        endMinute: 0,
        daysOfWeek: [1, 2, 3],
        enabled: true,
        language: "auto",
      })
    ).toBe("Schedule label is required.");

    expect(
      validateListeningSchedule({
        label: "Same Time",
        startHour: 9,
        startMinute: 0,
        endHour: 9,
        endMinute: 0,
        daysOfWeek: [1],
        enabled: true,
        language: "auto",
      })
    ).toBe("Start and end times cannot be identical.");
  });

  it("supports creating, toggling, checking active windows, and deleting multiple schedules", async () => {
    await upsertVoiceListeningSchedule({
      id: "morning",
      label: "Morning & Lunch",
      startHour: 8,
      startMinute: 0,
      endHour: 13,
      endMinute: 0,
      daysOfWeek: [1, 2, 3, 4, 5],
      enabled: true,
      language: "auto",
    });

    await upsertVoiceListeningSchedule({
      id: "afternoon",
      label: "Afternoon Workday",
      startHour: 14,
      startMinute: 0,
      endHour: 18,
      endMinute: 0,
      daysOfWeek: [1, 2, 3, 4, 5],
      enabled: true,
      language: "hinglish",
    });

    const list = await getVoiceListeningSchedules();
    expect(list).toHaveLength(2);

    // Non-Android default background status includes Silent VAD mode metadata cleanly
    const { getBackgroundVoiceStatus } = require("../lib/voiceSchedule");
    const status = await getBackgroundVoiceStatus();
    expect(status.modeLabel).toContain("Silent VAD");

    // Wednesday 10:30 AM local time -> Morning active, Afternoon inactive
    const wedMorning = new Date(2026, 9, 21, 10, 30, 0);
    expect(isScheduleActiveAt(list[0], wedMorning)).toBe(true);
    expect(isScheduleActiveAt(list[1], wedMorning)).toBe(false);

    // Toggle disabled
    const toggled = await toggleVoiceListeningSchedule("morning", false);
    expect(isScheduleActiveAt(toggled[0], wedMorning)).toBe(false);

    // Delete
    const afterDelete = await deleteVoiceListeningSchedule("afternoon");
    expect(afterDelete).toHaveLength(1);
  });

  it("documents Android 14-16 background microphone restriction accurately", () => {
    const info = getAndroidBackgroundMicPolicySummary();
    expect(info).toContain("Android 14");
    expect(info).toContain("persistent notification");
  });
});
