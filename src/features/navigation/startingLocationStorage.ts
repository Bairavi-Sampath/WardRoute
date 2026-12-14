const STORAGE_KEY = 'wardroute-starting-node';

export function readStartingLocation(): string | null {
  try {
    return window.sessionStorage.getItem(STORAGE_KEY)?.trim() || null;
  } catch (error) {
    console.warn('Unable to read the saved starting location.', error);
    return null;
  }
}

export function saveStartingLocation(nodeId: string): boolean {
  const normalizedId = nodeId.trim();
  if (!normalizedId) return false;

  try {
    window.sessionStorage.setItem(STORAGE_KEY, normalizedId);
    return true;
  } catch (error) {
    console.warn('Unable to save the starting location.', error);
    return false;
  }
}

export function clearStartingLocation(): boolean {
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
    return true;
  } catch (error) {
    console.warn('Unable to clear the saved starting location.', error);
    return false;
  }
}
