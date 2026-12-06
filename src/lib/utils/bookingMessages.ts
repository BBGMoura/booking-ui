import { format } from 'date-fns';
import type { BookingView } from '@/lib/types/booking';
import type { BookingConflict } from '@/lib/utils/bookingConflicts';
import { endOf, startOf, type BookingWithEitherDates } from '@/lib/utils/calendarEvents';

export const NOT_FREE_MESSAGE =
  'This time overlaps another booking in the room. Choose another time.';

/** @param sharedRoomMax the limit from Settings, or null if it couldn't be loaded */
export function shareableFullMessage(sharedRoomMax: number | null): string {
  return sharedRoomMax === null
    ? 'This time already has as many shared room bookings as the room allows. Choose another time.'
    : `This time already has ${sharedRoomMax} shared room bookings. Choose another time.`;
}
export const HIGH_DEMAND_MESSAGE = 'We are experiencing high demand. Please try again.';

const formatRange = (b: BookingView) =>
  `${format(new Date(startOf(b as BookingWithEitherDates)!), 'HH:mm')}–${format(new Date(endOf(b as BookingWithEitherDates)!), 'HH:mm')}`;

/** What to tell the user about a clash, naming the bookings in the way. */
export function conflictMessage(
  conflict: BookingConflict,
  isShareable: boolean,
  sharedRoomMax: number | null
): string {
  if (conflict.code === 'BOOKING_SHAREABLE_LIMIT') return shareableFullMessage(sharedRoomMax);
  const [first, ...rest] = conflict.bookings;
  const more = rest.length > 0 ? ` and ${rest.length} more` : '';
  if (!isShareable && conflict.bookings.every((b) => b.shareable)) {
    return `Overlaps a shared room booking (${formatRange(first)})${more}. Turn on Shared room to let others book at the same time, or choose another time.`;
  }
  return `Overlaps a booking (${formatRange(first)})${more}. Choose another time.`;
}
