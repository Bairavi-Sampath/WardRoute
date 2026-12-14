import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearStartingLocation,
  readStartingLocation,
  saveStartingLocation,
} from '../startingLocationStorage';

describe('starting location session storage', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it('stores and reads only the starting node identifier', () => {
    expect(saveStartingLocation(' F1-N-ENTRANCE ')).toBe(true);
    expect(readStartingLocation()).toBe('F1-N-ENTRANCE');
    expect(window.sessionStorage.length).toBe(1);
  });

  it('clears saved data and rejects an empty identifier', () => {
    expect(saveStartingLocation('  ')).toBe(false);
    expect(clearStartingLocation()).toBe(true);
    expect(readStartingLocation()).toBeNull();
  });
});
