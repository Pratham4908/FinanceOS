import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  getHiddenPagePaths,
  isPageHidden,
  setPageVisible,
} from "@/lib/pageVisibility";

describe("page visibility preferences", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it("hides and restores a More page independently", async () => {
    const hidden = await setPageVisible("/fixed-deposits", false);
    expect(hidden).toContain("/fixed-deposits");
    expect(isPageHidden("/fixed-deposits", await getHiddenPagePaths())).toBe(true);

    await setPageVisible("/fixed-deposits", true);
    expect(await getHiddenPagePaths()).not.toContain("/fixed-deposits");
  });

  it("rejects routes outside the user-visible page list", async () => {
    await expect(setPageVisible("/settings", false)).rejects.toThrow("cannot be hidden");
  });
});
