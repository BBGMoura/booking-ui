const KEY_PREFIX = 'booking-portal:tour-seen:';

function storageKey(uid: string): string {
  return `${KEY_PREFIX}${uid}`;
}

/** Private modes and blocked cookies can make localStorage throw, so try it for real. */
export function isTourStorageAvailable(): boolean {
  try {
    const probe = `${KEY_PREFIX}probe`;
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

export function hasSeenTour(uid: string): boolean {
  try {
    return window.localStorage.getItem(storageKey(uid)) !== null;
  } catch {
    return false;
  }
}

/** Remembers that this user finished or skipped the tour. */
export function markTourSeen(uid: string): void {
  try {
    window.localStorage.setItem(storageKey(uid), new Date().toISOString());
  } catch {
    // Nothing to do: the tour just may start again next time.
  }
}
