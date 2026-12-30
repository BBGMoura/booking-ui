import type { BookingView } from '@/lib/types/booking';
import {
  BOOKING_INTERVAL_MINUTES,
  isBookableRange,
  MIN_BOOKING_MINUTES,
} from '@/lib/utils/bookingTime';
import { endOf, startOf, type BookingWithEitherDates } from '@/lib/utils/calendarEvents';

export interface BookingConflict {
  /** The error code the backend would answer with. */
  code: 'BOOKING_CONFLICT' | 'BOOKING_SHAREABLE_LIMIT';
  /** The existing bookings in the way, earliest first. */
  bookings: BookingView[];
}

interface Range {
  start: Date;
  end: Date;
}

const rangeOf = (b: BookingView): Range => ({
  start: new Date(startOf(b as BookingWithEitherDates)!),
  end: new Date(endOf(b as BookingWithEitherDates)!),
});

const overlaps = (a: Range, b: Range) => a.start < b.end && a.end > b.start;

/**
 * Checks a new booking against the room's existing ones with the backend's
 * rules (`NonShareableConflictValidator`, then `ShareabilityLimitValidator`),
 * so a clash shows while the user is still choosing the time. The backend
 * still decides: someone can book in between.
 *
 * @param schedule the room's bookings on the day, from the schedule endpoint
 * @param sharedRoomMax the most shared room bookings at once, from Settings;
 *     null while unknown, which leaves that limit to the backend
 * @return the first rule broken, or null if the room looks free
 */
export function findConflict(
  schedule: BookingView[],
  booking: Range & { isShareable: boolean },
  sharedRoomMax: number | null
): BookingConflict | null {
  const overlapping = schedule
    .filter((b) => b.status !== 'CANCELLED')
    .filter((b) => overlaps(rangeOf(b), booking))
    .sort((a, b) => rangeOf(a).start.getTime() - rangeOf(b).start.getTime());

  const exclusive = overlapping.filter((b) => !b.shareable);
  if (exclusive.length > 0) return { code: 'BOOKING_CONFLICT', bookings: exclusive };

  if (!booking.isShareable) {
    return overlapping.length > 0 ? { code: 'BOOKING_CONFLICT', bookings: overlapping } : null;
  }

  if (sharedRoomMax === null) return null;

  // Shareable bookings may overlap, but no more than the limit at any moment.
  // The backend checks in 5-minute steps, and so does this.
  const step = BOOKING_INTERVAL_MINUTES * 60_000;
  for (let t = booking.start.getTime(); t < booking.end.getTime(); t += step) {
    const slot = { start: new Date(t), end: new Date(t + step) };
    const sharing = overlapping.filter((b) => overlaps(rangeOf(b), slot));
    if (sharing.length >= sharedRoomMax) {
      return { code: 'BOOKING_SHAREABLE_LIMIT', bookings: sharing };
    }
  }
  return null;
}

/**
 * Whether a shared room booking could still be made during `booking`: at least
 * one stretch as long as the shortest booking hasn't started and has space.
 */
export function hasSpaceToShare(
  schedule: BookingView[],
  booking: BookingView,
  sharedRoomMax: number | null,
  now = new Date()
): boolean {
  const { start, end } = rangeOf(booking);
  const step = BOOKING_INTERVAL_MINUTES * 60_000;
  const length = MIN_BOOKING_MINUTES * 60_000;
  for (let t = start.getTime(); t + length <= end.getTime(); t += step) {
    const slot = { start: new Date(t), end: new Date(t + length) };
    if (
      isBookableRange(slot, now) &&
      !findConflict(schedule, { ...slot, isShareable: true }, sharedRoomMax)
    ) {
      return true;
    }
  }
  return false;
}

/** Whether a range is over shared room bookings only, so it must be shared too. */
export function isOverSharedOnly(schedule: BookingView[], range: Range): boolean {
  return (
    findConflict(schedule, { ...range, isShareable: false }, null) !== null &&
    findConflict(schedule, { ...range, isShareable: true }, null) === null
  );
}
