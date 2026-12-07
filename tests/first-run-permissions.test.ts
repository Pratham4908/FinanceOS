import { beforeEach, describe, expect, it, jest } from "@jest/globals";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import { CURRENT_APP_BUILD } from "../lib/appUpdater";
import {
  getStartupPermissionPromptState,
  markPermissionPromptHandled,
} from "../lib/firstRunSetup";
import * as perms from "../lib/messageCapturePermissions";

describe("First-run and post-update non-forcing permission prompts", () => {
  const originalOs = Platform.OS;

  beforeEach(async () => {
    await AsyncStorage.clear();
    Object.defineProperty(Platform, "OS", { configurable: true, value: "android" });
  });

  afterAll(() => {
    Object.defineProperty(Platform, "OS", { configurable: true, value: originalOs });
  });

  it("shows all missing permissions on first run and stays silent once skipped or handled", async () => {
    const spy = jest.spyOn(perms, "getMessageCaptureAccess").mockResolvedValue({
      available: true,
      sms: false,
      microphone: false,
      postNotifications: false,
      notifications: false,
    });

    const first = await getStartupPermissionPromptState();
    expect(first.shouldShow).toBe(true);
    expect(first.isUpdatePrompt).toBe(false);
    expect(first.missingKeys).toEqual(["sms", "microphone", "postNotifications", "notifications"]);

    await markPermissionPromptHandled();

    const after = await getStartupPermissionPromptState();
    expect(after.shouldShow).toBe(false);
    spy.mockRestore();
  });

  it("shows only missing permissions once after an app update and never asks again on same build", async () => {
    await AsyncStorage.setItem("financeos_message_setup_seen_v1", "yes");
    await AsyncStorage.setItem("financeos_permission_prompt_build_v1", String(CURRENT_APP_BUILD - 1));

    const spy = jest.spyOn(perms, "getMessageCaptureAccess").mockResolvedValue({
      available: true,
      sms: true,
      microphone: false,
      postNotifications: true,
      notifications: false,
    });

    const updated = await getStartupPermissionPromptState();
    expect(updated.shouldShow).toBe(true);
    expect(updated.isUpdatePrompt).toBe(true);
    expect(updated.missingKeys).toEqual(["microphone", "notifications"]);

    await markPermissionPromptHandled();
    const repeatSameBuild = await getStartupPermissionPromptState();
    expect(repeatSameBuild.shouldShow).toBe(false);
    spy.mockRestore();
  });

  it("silently bumps the build marker without prompting if all permissions are already granted after update", async () => {
    await AsyncStorage.setItem("financeos_message_setup_seen_v1", "yes");
    await AsyncStorage.setItem("financeos_permission_prompt_build_v1", String(CURRENT_APP_BUILD - 1));

    const spy = jest.spyOn(perms, "getMessageCaptureAccess").mockResolvedValue({
      available: true,
      sms: true,
      microphone: true,
      postNotifications: true,
      notifications: true,
    });

    const updated = await getStartupPermissionPromptState();
    expect(updated.shouldShow).toBe(false);
    expect(await AsyncStorage.getItem("financeos_permission_prompt_build_v1")).toBe(String(CURRENT_APP_BUILD));
    spy.mockRestore();
  });
});
