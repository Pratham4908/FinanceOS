import {
  getPrivateStorageKey,
  getPrivateStorageUserId,
  setPrivateStorageUserId,
} from "../lib/privateStorage";

describe("private storage namespaces", () => {
  afterEach(() => setPrivateStorageUserId(null));

  it("separates private keys by signed-in user and uses a local scope when signed out", () => {
    setPrivateStorageUserId("user one");
    const firstUserKey = getPrivateStorageKey("finance-os-connections-v1");
    expect(firstUserKey).toBe("finance-os-connections-v1:user%20one");
    expect(getPrivateStorageUserId()).toBe("user one");

    setPrivateStorageUserId("user-two");
    expect(getPrivateStorageKey("finance-os-connections-v1")).toBe("finance-os-connections-v1:user-two");
    expect(getPrivateStorageKey("finance-os-connections-v1")).not.toBe(firstUserKey);

    setPrivateStorageUserId(null);
    expect(getPrivateStorageKey("finance-os-connections-v1")).toBe("finance-os-connections-v1:local");
  });
});
