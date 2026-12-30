import React, { createContext, useContext, useEffect, useState, useMemo, useRef, useCallback } from 'react';
import { loadRestaurants, buildCountryCityIndex, getCityCuisines, getCityCount } from '@/lib/dataLoader';
import { buildVocabulary } from '@/lib/similarity';
import { computeCityCapabilities } from '@/lib/capabilities';
import type { CityCapabilities } from '@/lib/capabilities';
import type { RestaurantParsed } from '@/types/restaurant';

import { useCommunity } from '@/context/CommunityContext';

interface RestaurantContextValue {
  data: RestaurantParsed[];
  loading: boolean;
  error: string | null;
  retry: () => void;
  countryCityIndex: Record<string, string[]>;
  vocabulary: string[];
  getCuisines: (city: string) => string[];
  getCount: (city: string) => number;
  getCityCapabilities: (city: string) => CityCapabilities;
}

const Ctx = createContext<RestaurantContextValue | null>(null);

export function RestaurantProvider({ children }: { children: React.ReactNode }) {
  const [baseData, setBaseData] = useState<RestaurantParsed[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]       = useState<string | null>(null);
  const { communityPlaces }     = useCommunity();

  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    let cancelled = false;
    loadRestaurants()
      .then(d => {
        if (!cancelled) {
          setBaseData(d);
          setError(null);
          setLoading(false);
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Failed to load data');
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [reloadNonce]);

  const retry = useCallback(() => {
    setError(null);
    setLoading(true);
    setReloadNonce(n => n + 1);
  }, []);

  const data = useMemo(() => {
    if (communityPlaces.length === 0) return baseData;
    return [...communityPlaces, ...baseData];
  }, [baseData, communityPlaces]);

  const countryCityIndex = useMemo(() => buildCountryCityIndex(data), [data]);
  const vocabulary       = useMemo(() => buildVocabulary(data), [data]);

  const getCuisines = (city: string) => getCityCuisines(data, city);
  const getCount    = (city: string) => getCityCount(data, city);

  // Cache capabilities per city, reset whenever `data` reference changes
  const capsCacheRef = useRef<{ data: RestaurantParsed[]; map: Map<string, CityCapabilities> }>({
    data: [],
    map: new Map(),
  });

  const getCityCapabilities = useCallback((city: string) => {
    if (capsCacheRef.current.data !== data) {
      capsCacheRef.current = { data, map: new Map() };
    }
    const existing = capsCacheRef.current.map.get(city);
    if (existing) return existing;
    const cityData = data.filter(r => r.city === city);
    const caps = computeCityCapabilities(cityData);
    capsCacheRef.current.map.set(city, caps);
    return caps;
  }, [data]);

  return (
    <Ctx.Provider value={{ data, loading, error, retry, countryCityIndex, vocabulary, getCuisines, getCount, getCityCapabilities }}>
      {children}
    </Ctx.Provider>
  );
}

export function useRestaurants(): RestaurantContextValue {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useRestaurants must be used inside <RestaurantProvider>');
  return ctx;
}
