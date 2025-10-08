'use client';

import { useState, useEffect } from 'react';
import { fetchStreams, type StreamItem } from '../lib/api';

interface UseStreamsResult {
  streams: StreamItem[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

/**
 * React hook for fetching and managing streams data
 */
export function useStreams(): UseStreamsResult {
  const [streams, setStreams] = useState<StreamItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStreamsData = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await fetchStreams();
      setStreams(response.data);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch streams';
      setError(errorMessage);
      console.error('Error fetching streams:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStreamsData();
  }, []);

  const refetch = () => {
    fetchStreamsData();
  };

  return {
    streams,
    isLoading,
    error,
    refetch,
  };
}
