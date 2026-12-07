let activeStorageUserId: string | null = null;

export function setPrivateStorageUserId(userId: string | null) {
  activeStorageUserId = userId;
}

export function getPrivateStorageUserId() {
  return activeStorageUserId;
}

export function getPrivateStorageKey(namespace: string, userId = activeStorageUserId) {
  const scope = userId ? encodeURIComponent(userId) : "local";
  return `${namespace}:${scope}`;
}
