import { CLASS_TYPES, type ClassType } from '@/lib/types/booking';
import { USER_ROLES } from '@/lib/types/auth';
import type { DanceClass } from '@/lib/types/danceClass';
import type { FloorFeeRequest } from '@/lib/api/danceClass';
import { CLASS_TYPE_LABELS } from '@/lib/utils/calendarEvents';

export interface FloorFeeRow {
  classType: ClassType;
  label: string;
  /** The active fee, or null when the booking type can't be booked. */
  fee: DanceClass | null;
}

/** Only room-hire booking types have a floor fee. Group class and Closed are studio use. */
export const ROOM_HIRE_CLASS_TYPES: ClassType[] = [
  CLASS_TYPES.PRIVATE,
  CLASS_TYPES.PRACTICE,
  CLASS_TYPES.OTHER,
];

/** One row per room-hire booking type, in the calendar's order, with its active fee if it has one. */
export function mergeFloorFees(fees: DanceClass[]): FloorFeeRow[] {
  return ROOM_HIRE_CLASS_TYPES.map((classType) => ({
    classType,
    label: CLASS_TYPE_LABELS[classType],
    fee: fees.find((r) => r.classType === classType && r.active) ?? null,
  }));
}

/** Whole pounds up to 999 with at most 2 decimals, as the backend's DanceClassRequest allows. */
export const PRICE_PATTERN = /^\d{1,3}(\.\d{1,2})?$/;

/** What a price can look like part-way through typing, e.g. "12." before the pence. */
const PARTIAL_PRICE_PATTERN = /^\d{0,3}(\.\d{0,2})?$/;

/**
 * The price field's next value: the typed or pasted text if it could still become a valid
 * price, or else the current value, so letters and extra digits never appear in the field.
 * A pasted "£20" or "1 000" is kept as digits.
 */
export function nextPriceInput(current: string, typed: string): string {
  const cleaned = typed.replace(/[£,\s]/g, '');
  return PARTIAL_PRICE_PATTERN.test(cleaned) ? cleaned : current;
}

/** An error message for the price field, or null when it's valid. */
export function validatePrice(value: string): string | null {
  const price = value.trim();
  if (!price) return 'Price per hour is required';
  if (!PRICE_PATTERN.test(price)) {
    return 'Enter a price from £0.00 to £999.99, with up to 2 decimal places';
  }
  return null;
}

export function buildFloorFeeRequest(
  classType: ClassType,
  price: string,
  adminOnly: boolean
): FloorFeeRequest {
  return {
    classType,
    pricePerHour: Number(price.trim()),
    role: adminOnly ? USER_ROLES.ADMIN : USER_ROLES.USER,
  };
}

export function formatPrice(price: number): string {
  return `£${price.toFixed(2)}`;
}
