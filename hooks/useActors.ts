'use client';

import { useState, useEffect } from 'react';
import { fetchActors, type ActorItem } from '../lib/api';

interface UseActorsResult {
  actors: ActorItem[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

/**
 * React hook for fetching and managing actors data
 */
export function useActors(): UseActorsResult {
  const [actors, setActors] = useState<ActorItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchActorsData = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await fetchActors();
      setActors(response.data);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch actors';
      setError(errorMessage);
      console.error('Error fetching actors:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchActorsData();
  }, []);

  const refetch = () => {
    fetchActorsData();
  };

  return {
    actors,
    isLoading,
    error,
    refetch,
  };
}

