import { TOUR_STEPS, getTourSteps, navTourId } from '@/lib/tour/steps';

const ALL_IDS = TOUR_STEPS.map((s) => s.id);

function mount(ids: string[]) {
  document.body.innerHTML = ids.map((id) => `<div data-tour="${id}"></div>`).join('');
}

const PAGE_IDS = [
  'calendar',
  'room-selector',
  'calendar-grid',
  'show-mine',
  'user-menu',
  'new-booking',
];
const NAV_IDS = ['/my-bookings', '/admin/users', '/admin/floor-fees', '/admin/settings'].map(
  navTourId
);

beforeEach(() => {
  // jsdom has no layout, so say every element is showing.
  jest
    .spyOn(HTMLElement.prototype, 'getClientRects')
    .mockReturnValue([{}] as unknown as DOMRectList);
});
afterEach(() => jest.restoreAllMocks());

const ids = (isAdmin: boolean) => getTourSteps(isAdmin).map((s) => s.id);

describe('getTourSteps', () => {
  beforeEach(() => mount([...PAGE_IDS, ...NAV_IDS]));

  it('gives a user the user steps in order, without admin steps', () => {
    expect(ids(false)).toEqual([
      'room-calendar',
      'room-selector',
      'calendar-grid',
      'show-mine',
      navTourId('/my-bookings'),
      'profile',
      'shared-room',
    ]);
  });

  it('gives an admin the user steps, then the admin steps that exist', () => {
    expect(ids(true)).toEqual([
      ...ids(false),
      navTourId('/admin/users'),
      navTourId('/admin/floor-fees'),
      navTourId('/admin/settings'),
    ]);
  });

  it('leaves out steps whose element is not on the page', () => {
    mount(['calendar', 'user-menu']);
    expect(ids(true)).toEqual(['room-calendar', 'profile']);
  });

  it('adds a later admin page once its link exists', () => {
    mount([...PAGE_IDS, ...NAV_IDS, navTourId('/admin/invoices')]);
    expect(ids(true)).toContain(navTourId('/admin/invoices'));
    expect(ids(false)).not.toContain(navTourId('/admin/invoices'));
  });

  it('leaves out elements that are not visible, and uses the visible match', () => {
    document.body.innerHTML =
      '<button data-tour="new-booking" id="hidden"></button><button data-tour="new-booking" id="shown"></button>';
    jest.spyOn(HTMLElement.prototype, 'getClientRects').mockImplementation(function (
      this: HTMLElement
    ) {
      return (this.id === 'shown' ? [{}] : []) as unknown as DOMRectList;
    });
    const steps = getTourSteps(false);
    expect(steps).toHaveLength(1);
    expect(steps[0].element.id).toBe('shown');

    document.body.innerHTML = '<button data-tour="new-booking" id="hidden"></button>';
    expect(getTourSteps(false)).toHaveLength(0);
  });

  it('only defines admin-only steps for the admin pages', () => {
    const adminOnly = TOUR_STEPS.filter((s) => s.adminOnly).map((s) => s.id);
    expect(adminOnly.every((id) => id.startsWith('nav-/admin/'))).toBe(true);
    expect(ALL_IDS.filter((id) => !adminOnly.includes(id))).toHaveLength(7);
  });
});
