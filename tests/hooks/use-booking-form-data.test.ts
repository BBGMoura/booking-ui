import { renderHook, waitFor } from '@testing-library/react';
import { useBookingFormData } from '@/hooks/use-booking-form-data';
import { getClassTypes, getDanceClass } from '@/lib/api/danceClass';
import type { ClassType } from '@/lib/types/booking';

import { getPublicStudioSettings } from '@/lib/api/settings';

jest.mock('@/lib/api/danceClass', () => ({ getClassTypes: jest.fn(), getDanceClass: jest.fn() }));
jest.mock('@/lib/api/settings', () => ({ getPublicStudioSettings: jest.fn() }));

const publicSettings = (sharedRoomMax: number) => ({
  studioName: 'ACS',
  recurringMaxDates: 12,
  recurringMaxActive: 5,
  sharedRoomMax,
  cancellationWindowHours: 24,
});

const danceClass = (classType: ClassType, pricePerHour: number) => ({
  classType,
  active: true,
  pricePerHour,
  role: 'ROLE_USER' as const,
});

beforeEach(() => {
  jest.mocked(getClassTypes).mockReset().mockResolvedValue(['PRIVATE', 'PRACTICE']);
  jest.mocked(getDanceClass).mockReset().mockResolvedValue(danceClass('PRIVATE', 20));
  jest.mocked(getPublicStudioSettings).mockReset().mockResolvedValue(publicSettings(3));
});

describe('useBookingFormData', () => {
  it('drops Group class from the booking types', async () => {
    jest.mocked(getClassTypes).mockResolvedValue(['PRIVATE', 'GROUP', 'UNAVAILABLE']);
    const { result } = renderHook(() => useBookingFormData(undefined));
    await waitFor(() => expect(result.current.classTypes).toEqual(['PRIVATE', 'UNAVAILABLE']));
  });

  it('reports no charge for Closed without fetching a price', async () => {
    const { result } = renderHook(() => useBookingFormData('UNAVAILABLE'));
    await waitFor(() => expect(result.current.classTypes).not.toBeNull());
    expect(result.current.noCharge).toBe(true);
    expect(result.current.pricePerHour).toBeNull();
    expect(getDanceClass).not.toHaveBeenCalled();
  });

  it('loads the class types once', async () => {
    const { result, rerender } = renderHook(({ c }) => useBookingFormData(c), {
      initialProps: { c: undefined as ClassType | undefined },
    });
    expect(result.current.classTypes).toBeNull();

    await waitFor(() => expect(result.current.classTypes).toEqual(['PRIVATE', 'PRACTICE']));
    rerender({ c: 'PRIVATE' });
    await waitFor(() => expect(result.current.pricePerHour).toBe(20));

    expect(getClassTypes).toHaveBeenCalledTimes(1);
    expect(result.current.classTypesFailed).toBe(false);
  });

  it('says when the class types could not be loaded', async () => {
    jest.mocked(getClassTypes).mockRejectedValue(new Error('offline'));
    const { result } = renderHook(() => useBookingFormData(undefined));

    await waitFor(() => expect(result.current.classTypesFailed).toBe(true));
    expect(result.current.classTypes).toBeNull();
  });

  it('has no price until a class type is chosen', async () => {
    const { result } = renderHook(() => useBookingFormData(undefined));
    await waitFor(() => expect(result.current.classTypes).not.toBeNull());

    expect(getDanceClass).not.toHaveBeenCalled();
    expect(result.current.pricePerHour).toBeNull();
  });

  it('never gives the previous class type’s price while the new one loads', async () => {
    let resolvePractice: (value: ReturnType<typeof danceClass>) => void = () => {};
    jest
      .mocked(getDanceClass)
      .mockResolvedValueOnce(danceClass('PRIVATE', 20))
      .mockReturnValueOnce(new Promise((resolve) => (resolvePractice = resolve)));
    const { result, rerender } = renderHook(({ c }) => useBookingFormData(c), {
      initialProps: { c: 'PRIVATE' as ClassType },
    });
    await waitFor(() => expect(result.current.pricePerHour).toBe(20));

    rerender({ c: 'PRACTICE' });
    expect(result.current.pricePerHour).toBeNull();

    resolvePractice(danceClass('PRACTICE', 10));
    await waitFor(() => expect(result.current.pricePerHour).toBe(10));
  });

  it('has no price when it could not be loaded', async () => {
    jest.mocked(getDanceClass).mockRejectedValue(new Error('offline'));
    const { result } = renderHook(() => useBookingFormData('PRIVATE'));

    await waitFor(() => expect(result.current.classTypes).not.toBeNull());
    expect(getDanceClass).toHaveBeenCalledWith('PRIVATE');
    expect(result.current.pricePerHour).toBeNull();
  });

  it('loads the most people who can share a room from Settings', async () => {
    jest.mocked(getPublicStudioSettings).mockResolvedValue(publicSettings(5));
    const { result } = renderHook(() => useBookingFormData(undefined));

    expect(result.current.sharedRoomMax).toBeNull();
    await waitFor(() => expect(result.current.sharedRoomMax).toBe(5));
  });

  it('has no sharing limit when Settings could not be loaded', async () => {
    jest.mocked(getPublicStudioSettings).mockRejectedValue(new Error('offline'));
    const { result } = renderHook(() => useBookingFormData(undefined));

    await waitFor(() => expect(result.current.classTypes).not.toBeNull());
    expect(result.current.sharedRoomMax).toBeNull();
  });
});
