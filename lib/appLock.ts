export const AUTO_LOCK_DELAY_OPTIONS = [1, 5, 15, 30] as const;

export function normalizeAutoLockDelay(value: unknown): number {
  return AUTO_LOCK_DELAY_OPTIONS.includes(value as (typeof AUTO_LOCK_DELAY_OPTIONS)[number])
    ? (value as number)
    : 5;
}

export function shouldAutoLockAfterBackground(
  biometricEnabled: boolean,
  autoLockMinutes: unknown,
  backgroundedAt: number | null,
  resumedAt: number
): boolean {
  if (!biometricEnabled || backgroundedAt === null || !Number.isFinite(resumedAt)) {
    return false;
  }

  const elapsed = resumedAt - backgroundedAt;
  if (elapsed < 0) return false;

  return elapsed >= normalizeAutoLockDelay(autoLockMinutes) * 60_000;
}
