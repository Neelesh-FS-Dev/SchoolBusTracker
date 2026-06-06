import { useEffect, useState } from 'react';

import { trackingService } from '../services/trackingService';
import { useTrackingStore } from '../store/trackingStore';
import { config } from '../constants/config';
import type { Bus } from '../types';

interface LiveTracking {
  bus: Bus | null;
  loading: boolean;
  isStale: boolean;
}

/**
 * Real-time subscription to a bus document. Also mirrors into the tracking
 * store and flags stale data so the UI can show "Last seen X min ago".
 */
export const useLiveTracking = (busId?: string): LiveTracking => {
  const [bus, setBus] = useState<Bus | null>(null);
  const [loading, setLoading] = useState(true);
  const setBusInStore = useTrackingStore(s => s.setBus);

  useEffect(() => {
    if (!busId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsub = trackingService.subscribeToBus(busId, next => {
      setBus(next);
      setLoading(false);
      if (next) {
        setBusInStore(next);
      }
    });
    return unsub;
  }, [busId, setBusInStore]);

  const lastMs = bus?.lastUpdated?.toMillis?.() ?? 0;
  const isStale = !!lastMs && Date.now() - lastMs > config.staleLocationThresholdMs;

  return { bus, loading, isStale };
};
