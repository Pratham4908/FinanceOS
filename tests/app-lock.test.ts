import AsyncStorage from "@react-native-async-storage/async-storage";
import { getAppLockEnabled, setAppLockEnabled, subscribeToAppLock } from "@/lib/appLock";

describe("optional app lock preference", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it("is off by default and can be enabled or disabled", async () => {
    expect(await getAppLockEnabled()).toBe(false);
    await setAppLockEnabled(true);
    expect(await getAppLockEnabled()).toBe(true);
    await setAppLockEnabled(false);
    expect(await getAppLockEnabled()).toBe(false);
  });

  it("notifies the root app when the lock preference changes", async () => {
    const changes: boolean[] = [];
    const unsubscribe = subscribeToAppLock((enabled) => changes.push(enabled));
    await setAppLockEnabled(true);
    unsubscribe();
    await setAppLockEnabled(false);
    expect(changes).toEqual([true]);
  });
});
