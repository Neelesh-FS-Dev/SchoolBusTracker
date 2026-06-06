import { useEffect, useState } from 'react';

import { routeService } from '../services/routeService';
import type { Route, Stop } from '../types';

interface UseRoute {
  route: Route | null;
  stops: Stop[];
  loading: boolean;
}

/** Subscribes to a route doc + its ordered stops sub-collection. */
export const useRoute = (routeId?: string): UseRoute => {
  const [route, setRoute] = useState<Route | null>(null);
  const [stops, setStops] = useState<Stop[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!routeId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsubRoute = routeService.subscribeToRoute(routeId, r => {
      setRoute(r);
      setLoading(false);
    });
    const unsubStops = routeService.subscribeToStops(routeId, setStops);
    return () => {
      unsubRoute();
      unsubStops();
    };
  }, [routeId]);

  return { route: route ? { ...route, stops } : null, stops, loading };
};
