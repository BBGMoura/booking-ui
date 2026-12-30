export interface TourStepConfig {
  id: string;
  /** CSS selector for the real element. The first visible match is used. */
  selector: string;
  title: string;
  description: string;
  adminOnly?: boolean;
}

export interface ResolvedTourStep {
  id: string;
  element: HTMLElement;
  title: string;
  description: string;
}

/** Where the page steps point, so the tour has to start here. */
export const TOUR_START_PATH = '/calendar';
export const TOUR_READY_SELECTOR = '[data-tour="calendar-grid"]';

/** The `data-tour` value on a sidebar link. */
export function navTourId(url: string): string {
  return `nav-${url}`;
}

function navStep(
  url: string,
  title: string,
  description: string,
  adminOnly = false
): TourStepConfig {
  return {
    id: navTourId(url),
    selector: `[data-tour="${navTourId(url)}"]`,
    title,
    description,
    adminOnly,
  };
}

/**
 * In the order they're shown. A step whose element isn't on the page (a page
 * that isn't built yet, or a sidebar hidden on a phone) is left out, so a new
 * page only needs a step added here and a `data-tour` on its link.
 */
export const TOUR_STEPS: TourStepConfig[] = [
  {
    id: 'room-calendar',
    selector: '[data-tour="calendar"]',
    title: 'Room calendar',
    description: 'This is where you book a room.',
  },
  {
    id: 'room-selector',
    selector: '[data-tour="room-selector"]',
    title: 'Choose a room',
    description: "Choose a room to see when it's free.",
  },
  {
    id: 'calendar-grid',
    selector: '[data-tour="calendar-grid"]',
    title: 'Pick a time',
    description: 'Drag across a free time to start a booking.',
  },
  {
    id: 'show-mine',
    selector: '[data-tour="show-mine"]',
    title: 'Show my bookings',
    description: 'See your bookings across all rooms.',
  },
  navStep('/my-bookings', 'My bookings', 'See and cancel your bookings here.'),
  {
    id: 'profile',
    selector: '[data-tour="user-menu"]',
    title: 'Profile',
    description: 'Open this menu, then Profile, to update your details and password.',
  },
  {
    id: 'shared-room',
    selector: '[data-tour="new-booking"]',
    title: 'Shared rooms',
    description:
      'When you book a room for private lessons, practice or other use, you can tick Shared room so others can book it at the same time, up to the limit in Settings. You can book any free time, or a shared room that has space. You can’t book over a booking that isn’t shared, a group class or a time the studio has closed.',
  },
  navStep('/admin/users', 'Users', 'Invite people and manage who can book.', true),
  navStep(
    '/admin/floor-fees',
    'Floor fees',
    'Set the price per hour for each kind of room hire.',
    true
  ),
  navStep('/admin/recurring', 'Recurring bookings', 'Repeat a booking on several dates.', true),
  navStep(
    '/admin/timetables',
    'Timetables',
    'Plan the studio’s group classes for each term.',
    true
  ),
  navStep(
    '/admin/invoices',
    'Invoices',
    'See what each person owes and mark invoices as settled.',
    true
  ),
  navStep('/admin/settings', 'Settings', 'Change the studio’s limits, billing and so on.', true),
];

export function isElementVisible(el: HTMLElement): boolean {
  if (el.getClientRects().length === 0) return false;
  const style = window.getComputedStyle(el);
  return style.visibility !== 'hidden' && style.display !== 'none';
}

/** The first match that is actually showing, e.g. the button for this screen size. */
function findVisible(selector: string, root: ParentNode): HTMLElement | null {
  const matches = Array.from(root.querySelectorAll<HTMLElement>(selector));
  return matches.find(isElementVisible) ?? null;
}

/** The steps this person gets right now: admin steps for admins, and only those on the page. */
export function getTourSteps(
  isAdmin: boolean,
  root: ParentNode = document,
  config: TourStepConfig[] = TOUR_STEPS
): ResolvedTourStep[] {
  return config.flatMap((step) => {
    if (step.adminOnly && !isAdmin) return [];
    const element = findVisible(step.selector, root);
    return element
      ? [{ id: step.id, element, title: step.title, description: step.description }]
      : [];
  });
}
