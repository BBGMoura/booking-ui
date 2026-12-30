import { hasSeenTour, isTourStorageAvailable, markTourSeen } from '@/lib/tour/storage';

beforeEach(() => window.localStorage.clear());

describe('tour storage', () => {
  it('has not seen the tour until it is marked', () => {
    expect(hasSeenTour('u1')).toBe(false);
    markTourSeen('u1');
    expect(hasSeenTour('u1')).toBe(true);
  });

  it('keeps each user separate', () => {
    markTourSeen('u1');
    expect(hasSeenTour('u2')).toBe(false);
  });

  it('is available when localStorage works, and leaves nothing behind', () => {
    expect(isTourStorageAvailable()).toBe(true);
    expect(window.localStorage.length).toBe(0);
  });

  it('is unavailable when localStorage throws', () => {
    const spy = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(isTourStorageAvailable()).toBe(false);
    expect(() => markTourSeen('u1')).not.toThrow();
    spy.mockRestore();
  });
});
