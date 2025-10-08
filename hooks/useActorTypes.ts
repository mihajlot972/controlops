'use client';

import { useState, useEffect } from 'react';
import { fetchActorTypes, type ActorTypeItem } from '../lib/api';

interface UseActorTypesResult {
  actorTypes: ActorTypeItem[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

/**
 * React hook for fetching and managing actor types data
 */
export function useActorTypes(): UseActorTypesResult {
  const [actorTypes, setActorTypes] = useState<ActorTypeItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchActorTypesData = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await fetchActorTypes();
      setActorTypes(response.data.types);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch actor types';
      setError(errorMessage);
      console.error('Error fetching actor types:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchActorTypesData();
  }, []);

  const refetch = () => {
    fetchActorTypesData();
  };

  return {
    actorTypes,
    isLoading,
    error,
    refetch,
  };
}
