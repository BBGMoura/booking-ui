import { act, render, screen } from '@testing-library/react';
import { TourProvider, useTour } from '@/components/tour/TourProvider';
import { useAuth } from '@/lib/context/AuthContext';
import { hasSeenTour, markTourSeen } from '@/lib/tour/storage';

const mockPush = jest.fn();
let mockPathname = '/calendar';
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
  usePathname: () => mockPathname,
}));
jest.mock('@/lib/context/AuthContext');
jest.mock('driver.js/dist/driver.css', () => ({}), { virtual: true });

const mockDrive = jest.fn();
const mockDestroy = jest.fn();
let driverConfig: { steps: { popover: { title: string } }[]; onDestroyed: () => void };
jest.mock('driver.js', () => ({
  driver: (config: typeof driverConfig) => {
    driverConfig = config;
    return { drive: mockDrive, destroy: mockDestroy };
  },
}));

function setUser(role: string, uid = 'u1') {
  (useAuth as jest.Mock).mockReturnValue({
    user: { uid },
    hasRole: (r: string) => r === role,
  });
}

function mountPage() {
  document.body.innerHTML = `
    <div data-tour="calendar"></div><div data-tour="calendar-grid"></div>
    <div data-tour="nav-/admin/users"></div>`;
}

function ReplayButton() {
  const { startTour } = useTour();
  return <button onClick={startTour}>Replay</button>;
}

async function renderProvider() {
  render(
    <TourProvider>
      <ReplayButton />
    </TourProvider>
  );
  await act(async () => {});
}

beforeEach(() => {
  window.localStorage.clear();
  mockPathname = '/calendar';
  mountPage();
  jest
    .spyOn(HTMLElement.prototype, 'getClientRects')
    .mockReturnValue([{}] as unknown as DOMRectList);
  setUser('ROLE_USER');
});
afterEach(() => jest.restoreAllMocks());

describe('TourProvider', () => {
  it('starts automatically the first time', async () => {
    await renderProvider();

    expect(mockDrive).toHaveBeenCalledTimes(1);
  });

  it('does not start again once the user has finished or skipped it', async () => {
    markTourSeen('u1');

    await renderProvider();

    expect(mockDrive).not.toHaveBeenCalled();
  });

  it('remembers the tour once it is closed, per user', async () => {
    await renderProvider();

    act(() => driverConfig.onDestroyed());

    expect(hasSeenTour('u1')).toBe(true);
    expect(hasSeenTour('u2')).toBe(false);
  });

  it('does not start automatically when localStorage is unavailable, but replay works', async () => {
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });

    await renderProvider();
    expect(mockDrive).not.toHaveBeenCalled();

    await act(async () => screen.getByText('Replay').click());
    expect(mockDrive).toHaveBeenCalledTimes(1);
  });

  it('replays even after it has been seen', async () => {
    markTourSeen('u1');
    await renderProvider();

    await act(async () => screen.getByText('Replay').click());

    expect(mockDrive).toHaveBeenCalledTimes(1);
  });

  it('goes to the room calendar first when started elsewhere', async () => {
    mockPathname = '/dashboard';

    await renderProvider();

    expect(mockPush).toHaveBeenCalledWith('/calendar');
  });

  it('gives users no admin steps and admins the admin steps', async () => {
    await renderProvider();
    expect(driverConfig.steps.map((s) => s.popover.title)).not.toContain('Users');

    mockDrive.mockClear();
    setUser('ROLE_ADMIN', 'u2');
    await renderProvider();
    expect(driverConfig.steps.map((s) => s.popover.title)).toContain('Users');
  });

  it('does not count a tour closed by leaving the app as skipped', async () => {
    mockDestroy.mockImplementation(() => driverConfig.onDestroyed());
    render(
      <TourProvider>
        <ReplayButton />
      </TourProvider>
    ).unmount();
    await act(async () => {});

    expect(hasSeenTour('u1')).toBe(false);
  });
});
