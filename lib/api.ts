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

export interface ValidationResponse {
  success: boolean;
  naturalLanguage: string;
  parsedRule?: Record<string, unknown>;
  confidence?: number;
  errors?: string[];
  warnings?: string[];
}

export interface DeployResponse {
  success: boolean;
  naturalLanguage: string;
  parsedRule?: Record<string, unknown>;
  deployed: boolean;
  gearId?: string;
  confidence: number;
  errors?: string[];
  warnings?: string[];
}

/**
 * Validate a natural language rule against the backend
 * @param command The natural language string to validate
 */
export async function validateRule(command: string): Promise<ValidationResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/automation/natural/validate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ command }),
    });
  
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ message: `HTTP Error: ${response.status} ${response.statusText}` }));
      throw new Error(errorData.message || `Failed to validate rule.`);
    }
    
    return response.json();
  } catch (error) {
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new Error(`Cannot connect to backend at ${API_BASE_URL}.`);
    }
    throw error;
  }
}

/**
 * Deploy a natural language rule to Redis Gears
 * @param command The natural language string to deploy
 * @param ruleId Optional rule ID (will auto-generate if not provided)
 */
export async function deployRule(command: string, ruleId?: string): Promise<DeployResponse> {
  try {
    const payload = {
      command,
      ruleId: ruleId || `ui-rule-${Date.now()}`,
      deploy: true,
      context: {
        defaultPhoneField: "metadata.phone_number",
        messagePrefix: "🔧 [UI]"
      }
    };

    const response = await fetch(`${API_BASE_URL}/automation/natural`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
  
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ message: `HTTP Error: ${response.status} ${response.statusText}` }));
      throw new Error(errorData.message || `Failed to deploy rule.`);
    }
    
    return response.json();
  } catch (error) {
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new Error(`Cannot connect to backend at ${API_BASE_URL}.`);
    }
    throw error;
  }
}
