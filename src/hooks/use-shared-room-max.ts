import { useEffect, useState } from 'react';
import { getPublicStudioSettings } from '@/lib/api/settings';

/**
 * The most people who can book a shared room at once, from Settings.
 *
 * @return null while loading or if loading failed, which leaves the limit to
 *     the backend
 */
export function useSharedRoomMax(): number | null {
  const [sharedRoomMax, setSharedRoomMax] = useState<number | null>(null);

  useEffect(() => {
    let current = true;
    getPublicStudioSettings()
      .then((settings) => {
        if (current) setSharedRoomMax(settings.sharedRoomMax);
      })
      .catch(() => {});
    return () => {
      current = false;
    };
  }, []);

  return sharedRoomMax;
}
