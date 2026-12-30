import { fireEvent, render, screen } from '@testing-library/react';
import type { CalendarController } from '@fullcalendar/react';
import { BookingsCalendar } from '@/components/bookings/BookingsCalendar';

type Span = { start: Date; end: Date };
type Allow = (span: Span) => boolean;

type ViewProps = {
  selectAllow: Allow;
  eventAllow: Allow;
  eventResizableFromStart?: boolean;
  views?: Record<string, unknown>;
  buttons?: Record<string, { text: string }>;
  dateClick: () => void;
  select: (info: Span & { view: unknown }) => void;
};

let mockIsMobile = false;
jest.mock('@/hooks/use-media-query', () => ({ useMediaQuery: () => mockIsMobile }));

const mockToolbarProps: { current: { availableViews: string[] } } = {
  current: { availableViews: [] },
};

const mockViewProps: { current: ViewProps } = {
  current: {
    selectAllow: () => true,
    eventAllow: () => true,
    dateClick: () => {},
    select: () => {},
  },
};

jest.mock('@/components/ui/event-calendar-views', () => ({
  EventCalendarViews: (props: ViewProps) => {
    mockViewProps.current = props;
    return (
      <div data-testid="grid">
        <div className="booking-open" data-testid="open-tile">
          <div data-event-id="s1" />
        </div>
      </div>
    );
  },
}));

// FullCalendar ships ES modules, which Jest doesn't transform.
jest.mock('@fullcalendar/react', () => ({ useCalendarController: () => ({}) }));
jest.mock('@fullcalendar/react/interaction', () => ({}));
jest.mock('@fullcalendar/react/list', () => ({}));
jest.mock('@fullcalendar/react/timegrid', () => ({}));

jest.mock('@/components/bookings/BookingsCalendarToolbar', () => ({
  BookingsCalendarToolbar: (props: { availableViews: string[] }) => {
    mockToolbarProps.current = props;
    return null;
  },
}));

const renderCalendar = () => {
  render(
    <BookingsCalendar
      controller={{} as CalendarController}
      height="auto"
      events={[]}
      onSelect={jest.fn()}
    />
  );
  return mockViewProps.current;
};

// A Monday far in the future (weekday hours are 09:00-19:00).
const at = (hours: number, minutes = 0) => new Date(2099, 0, 5, hours, minutes);

describe.each(['selectAllow', 'eventAllow'] as const)('BookingsCalendar %s', (rule) => {
  it('allows a range within opening hours', () => {
    expect(renderCalendar()[rule]({ start: at(10), end: at(11) })).toBe(true);
  });

  it('rejects a range starting before opening time', () => {
    expect(renderCalendar()[rule]({ start: at(8, 30), end: at(9, 30) })).toBe(false);
  });

  it('rejects a range ending after closing time', () => {
    expect(renderCalendar()[rule]({ start: at(18), end: at(19, 30) })).toBe(false);
  });

  it('rejects a range in the past', () => {
    const start = new Date(2000, 0, 3, 10);
    const end = new Date(2000, 0, 3, 11);
    expect(renderCalendar()[rule]({ start, end })).toBe(false);
  });
});

describe('BookingsCalendar placeholder', () => {
  it('can be resized from its start as well as its end', () => {
    expect(renderCalendar().eventResizableFromStart).toBe(true);
  });
});

describe('BookingsCalendar multi-day view', () => {
  afterEach(() => {
    mockIsMobile = false;
  });

  it('offers Week, Multi-day and Day on phones, with a 3-day view moving a day at a time', () => {
    mockIsMobile = true;
    const props = renderCalendar();
    expect(mockToolbarProps.current.availableViews).toEqual([
      'timeGridWeek',
      'timeGridMultiDay',
      'timeGridDay',
    ]);
    expect(props.views?.timeGridMultiDay).toMatchObject({
      type: 'timeGrid',
      duration: { days: 3 },
      dateIncrement: { days: 1 },
      dayHeaderFormat: { weekday: 'short', day: 'numeric' },
    });
    expect(props.buttons?.timeGridMultiDay.text).toBe('Multi-day');
  });

  it('keeps the multi-day view registered on wide screens so leaving it does not error', () => {
    const props = renderCalendar();
    expect(props.views?.timeGridMultiDay).toMatchObject({
      type: 'timeGrid',
      duration: { days: 3 },
    });
    expect(props.views?.timeGridWeek).toBeUndefined();
  });

  it('offers only Week and Day on wide screens', () => {
    renderCalendar();
    expect(mockToolbarProps.current.availableViews).toEqual(['timeGridWeek', 'timeGridDay']);
  });
});

describe('BookingsCalendar tiles that can be booked over', () => {
  const details = { uid: 's1' };
  const view = { calendar: { unselect: jest.fn() } };

  function setup() {
    const onSelect = jest.fn();
    const onBookingClick = jest.fn();
    render(
      <BookingsCalendar
        controller={{} as CalendarController}
        height="auto"
        events={[{ id: 's1', extendedProps: { details } }]}
        onSelect={onSelect}
        onBookingClick={onBookingClick}
      />
    );
    const tile = screen.getByTestId('open-tile');
    tile.getBoundingClientRect = () => ({ left: 0, right: 100, top: 0, bottom: 100 }) as DOMRect;
    const press = (clientX: number, clientY: number) =>
      fireEvent(
        screen.getByTestId('grid'),
        new MouseEvent('pointerdown', { bubbles: true, clientX, clientY })
      );
    return { onSelect, onBookingClick, tile, press };
  }

  it.each([
    [5, 5],
    [95, 95],
  ])('opens the details when pressed anywhere on the tile (%i, %i)', (x, y) => {
    const { onSelect, onBookingClick, tile, press } = setup();
    press(x, y);
    mockViewProps.current.select({ start: at(10), end: at(10, 15), view });
    mockViewProps.current.dateClick();
    expect(onBookingClick).toHaveBeenCalledWith(details, tile);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('picks a range when dragged from the tile', () => {
    const { onSelect, onBookingClick, press } = setup();
    press(50, 50);
    mockViewProps.current.select({ start: at(10), end: at(11), view });
    expect(onSelect).toHaveBeenCalledWith({ start: at(10), end: at(11) });
    expect(onBookingClick).not.toHaveBeenCalled();
  });

  it('still picks a slot from a press on empty space', () => {
    const { onSelect, onBookingClick, press } = setup();
    press(150, 50);
    mockViewProps.current.select({ start: at(10), end: at(10, 15), view });
    mockViewProps.current.dateClick();
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onBookingClick).not.toHaveBeenCalled();
  });
});
