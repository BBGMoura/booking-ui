'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { driver, type Driver } from 'driver.js';
import 'driver.js/dist/driver.css';
import { useAuth } from '@/lib/context/AuthContext';
import { USER_ROLES } from '@/lib/types/auth';
import { hasSeenTour, isTourStorageAvailable, markTourSeen } from '@/lib/tour/storage';
import { TOUR_READY_SELECTOR, TOUR_START_PATH, getTourSteps } from '@/lib/tour/steps';

const READY_TIMEOUT_MS = 3000;
const READY_POLL_MS = 100;

interface TourContextType {
  startTour: () => void;
}

const TourContext = createContext<TourContextType | null>(null);

export function useTour(): TourContextType {
  const context = useContext(TourContext);
  if (!context) throw new Error('useTour must be used within a TourProvider');
  return context;
}

/** Resolves once the page the tour starts on has drawn (or after a short wait). */
function waitForPage(): Promise<void> {
  return new Promise((resolve) => {
    const startedAt = Date.now();
    const check = () => {
      if (
        document.querySelector(TOUR_READY_SELECTOR) ||
        Date.now() - startedAt >= READY_TIMEOUT_MS
      ) {
        resolve();
      } else {
        setTimeout(check, READY_POLL_MS);
      }
    };
    check();
  });
}

/**
 * Runs the guided tour: automatically the first time someone signs in, and
 * again whenever `startTour` is called ("Take the tour" in the user menu).
 */
export function TourProvider({ children }: { children: React.ReactNode }) {
  const { user, hasRole } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const activeRef = useRef<Driver | null>(null);
  const runIdRef = useRef(0);
  const pathnameRef = useRef(pathname);
  const autoStartedRef = useRef(false);
  const uid = user?.uid;
  const isAdmin = hasRole(USER_ROLES.ADMIN);

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  const startTour = useCallback(() => {
    if (!uid) return;
    const runId = ++runIdRef.current;
    const previous = activeRef.current;
    activeRef.current = null;
    previous?.destroy();

    async function run() {
      if (pathnameRef.current !== TOUR_START_PATH) router.push(TOUR_START_PATH);
      await waitForPage();
      // A newer start (or an unmount) replaced this one while waiting.
      if (runId !== runIdRef.current || uid === undefined) return;

      const steps = getTourSteps(isAdmin);
      if (steps.length === 0) return;

      const tour = driver({
        showProgress: true,
        allowClose: true,
        smoothScroll: true,
        popoverClass: 'tour-popover',
        nextBtnText: 'Next',
        prevBtnText: 'Back',
        doneBtnText: 'Done',
        progressText: '{{current}} of {{total}}',
        steps: steps.map((step) => ({
          element: step.element,
          popover: { title: step.title, description: step.description },
        })),
        onPopoverRender: (popover) => {
          const skip = document.createElement('button');
          skip.type = 'button';
          skip.textContent = 'Skip tour';
          skip.className = 'tour-skip';
          skip.addEventListener('click', () => tour.destroy());
          popover.footer.prepend(skip);
        },
        onDestroyed: () => {
          // Only a finish or skip counts. Replacing or closing the tour from
          // here clears activeRef first.
          if (activeRef.current !== tour) return;
          activeRef.current = null;
          markTourSeen(uid);
        },
      });
      activeRef.current = tour;
      tour.drive();
    }

    void run();
  }, [uid, isAdmin, router]);

  // First sign-in: start once, unless this browser can't remember that it has.
  useEffect(() => {
    if (!uid || autoStartedRef.current) return;
    autoStartedRef.current = true;
    if (!isTourStorageAvailable() || hasSeenTour(uid)) return;
    startTour();
  }, [uid, startTour]);

  // Signing out or leaving the app closes the tour.
  useEffect(() => {
    return () => {
      runIdRef.current++;
      const tour = activeRef.current;
      activeRef.current = null;
      tour?.destroy();
    };
  }, []);

  const value = useMemo(() => ({ startTour }), [startTour]);
  return <TourContext.Provider value={value}>{children}</TourContext.Provider>;
}
