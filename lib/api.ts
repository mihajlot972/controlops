// API client functions for the NestJS backend

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4001';

export interface StreamItem {
  id: string;
  name: string;
  description: string;
  type: 'stream';
}

export interface StreamsResponse {
  streams: StreamItem[];
}

/**
 * Fetch streams configuration from the backend
 */
export async function fetchStreams(): Promise<StreamsResponse> {
  const response = await fetch(`${API_BASE_URL}/pipelines/streams`);
  
  if (!response.ok) {
    throw new Error(`Failed to fetch streams: ${response.status} ${response.statusText}`);
  }
  
  return response.json();
}
