// API client functions for the NestJS backend

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

export interface StreamItem {
  stream_id: string;
  stream_name: string;
  dto: string;
  description: string;
  consumer_group: string;
  batch_size: number;
  block_time: number;
  auto_create: boolean;
  consumer?: {
    enabled: boolean;
    parallel_workflows: boolean;
    retry?: {
      enabled: boolean;
      maxAttempts: number;
      delayMs: number;
      factor: number;
      statusCodes: number[];
    };
  };
  consumer_name: string;
}

export interface StreamsResponse {
  success: boolean;
  data: StreamItem[];
}

/**
 * Fetch streams configuration from the backend
 */
export async function fetchStreams(): Promise<StreamsResponse> {
  const response = await fetch(`${API_BASE_URL}/api/streams`);
  
  if (!response.ok) {
    throw new Error(`Failed to fetch streams: ${response.status} ${response.statusText}`);
  }
  
  return response.json();
}

/**
 * Fetch a specific DTO schema by dto_id
 */
export interface DTOResponse {
  success: boolean;
  data: {
    dto_id: string;
    description: string;
    schema: DTOSchema;
  };
}

export async function fetchDTO(dtoId: string): Promise<DTOResponse> {
  const response = await fetch(`${API_BASE_URL}/api/dtos/${dtoId}`);
  
  if (!response.ok) {
    throw new Error(`Failed to fetch DTO: ${response.status} ${response.statusText}`);
  }
  
  return response.json();
}

export interface ActorTypeItem {
  type: string;
  implemented: boolean;
  description: string;
  configSchema: Record<string, unknown> | null;
  features: string[];
  examples: string[];
}

export interface ActorTypesResponse {
  success: boolean;
  data: {
    types: ActorTypeItem[];
    totalTypes: number;
    implementedTypes: number;
  };
}

/**
 * Fetch actor types configuration from the backend
 */
export async function fetchActorTypes(): Promise<ActorTypesResponse> {
  const response = await fetch(`${API_BASE_URL}/api/actors/types`);
  
  if (!response.ok) {
    throw new Error(`Failed to fetch actor types: ${response.status} ${response.statusText}`);
  }
  
  return response.json();
}

export interface ActorItem {
  actor_id: string;
  type: string;
  description: string;
  hooks?: {
    beforeRequest?: {
      type: string;
      fetcher: string;
      inject?: Record<string, string>;
      cache?: {
        enabled: boolean;
        key: string;
        ttl: number;
      };
    };
  };
  config: Record<string, unknown>;
  input_schema?: Record<string, unknown>;
  output_schema?: Record<string, unknown>;
  idempotency?: {
    enabled: boolean;
    keyPath: string;
    headerName: string;
  };
}

export interface ActorsResponse {
  success: boolean;
  data: ActorItem[];
}

/**
 * Fetch all actors from the backend
 */
export async function fetchActors(): Promise<ActorsResponse> {
  const response = await fetch(`${API_BASE_URL}/api/actors`);
  
  if (!response.ok) {
    throw new Error(`Failed to fetch actors: ${response.status} ${response.statusText}`);
  }
  
  return response.json();
}

// DTO Creation Types and Functions
export interface DTOSchema {
  type: string;
  properties: Record<string, unknown>;
  required?: string[];
  additionalProperties?: boolean;
}

export interface CreateDTORequest {
  dto_id: string;
  description: string;
  schema: DTOSchema;
}

export interface CreateDTOResponse {
  success: boolean;
  data: {
    dto_id: string;
    description: string;
    schema: DTOSchema;
  };
}

/**
 * Create a new DTO
 */
export async function createDTO(request: CreateDTORequest): Promise<CreateDTOResponse> {
  const response = await fetch(`${API_BASE_URL}/api/dtos`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  });
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ message: `HTTP Error: ${response.status} ${response.statusText}` }));
    throw new Error(errorData.message || 'Failed to create DTO');
  }
  
  return response.json();
}

// Stream Creation Types and Functions
export interface CreateStreamRequest {
  stream_id: string;
  stream_name: string;
  dto: string;
  description: string;
  batch_size?: number;
  auto_create?: boolean;
}

export interface CreateStreamResponse {
  success: boolean;
  data: {
    stream_id: string;
    stream_name: string;
    dto: string;
    description: string;
    consumer_group: string;
    consumer_name: string;
    batch_size: number;
    block_time: number;
    auto_create: boolean;
  };
}

/**
 * Create a new stream
 */
export async function createStream(request: CreateStreamRequest): Promise<CreateStreamResponse> {
  const response = await fetch(`${API_BASE_URL}/api/streams`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  });
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ message: `HTTP Error: ${response.status} ${response.statusText}` }));
    throw new Error(errorData.message || 'Failed to create stream');
  }
  
  return response.json();
}

// Consumer Start Types and Functions
export interface StartConsumerResponse {
  success: boolean;
  message: string;
}

/**
 * Start a consumer for a specific stream
 */
export async function startConsumer(streamId: string): Promise<StartConsumerResponse> {
  const response = await fetch(`${API_BASE_URL}/api/consumers/${streamId}/start`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
  });
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ message: `HTTP Error: ${response.status} ${response.statusText}` }));
    throw new Error(errorData.message || `Failed to start consumer for stream: ${streamId}`);
  }
  
  return response.json();
}

// Actor Creation Types and Functions
export interface CreateActorRequest {
  actor_id: string;
  type: 'http' | 'oracle';
  description: string;
  hooks?: {
    beforeRequest?: {
      type: string;
      fetcher: string;
      cache?: {
        enabled: boolean;
        key: string;
        ttl: number;
      };
      inject?: Record<string, string>;
    };
  };
  config: {
    method?: string;
    url?: string;
    headers?: Record<string, string>;
    body?: Record<string, unknown>;
    timeout?: number;
    retry?: {
      enabled: boolean;
      maxAttempts: number;
      delayMs?: number;
      factor?: number;
      statusCodes?: number[];
    };
    connection?: {
      host: string;
      port: number;
      username: string;
      password: string;
      serviceName?: string;
      sid?: string;
      poolSize?: number;
    };
    query?: string;
    queryType?: 'select' | 'insert' | 'update' | 'delete';
    params?: Record<string, string>;
  };
  input_schema?: {
    type: string;
    properties?: Record<string, unknown>;
    required?: string[];
    additionalProperties?: boolean;
  };
  output_schema?: {
    type: string;
    properties?: Record<string, unknown>;
    required?: string[];
  };
}

export interface CreateActorResponse {
  success: boolean;
  data: CreateActorRequest;
}

/**
 * Create a new actor
 */
export async function createActor(request: CreateActorRequest): Promise<CreateActorResponse> {
  const response = await fetch(`${API_BASE_URL}/api/actors`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  });
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => ({ message: `HTTP Error: ${response.status} ${response.statusText}` }));
    throw new Error(errorData.message || 'Failed to create actor');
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

export interface CompilerRequest {
  description: string;
  stream: string;
  actors: Record<string, string>;
}

export interface CompilerResponse {
  success: boolean;
  valid: boolean;
  errors: (string | { message: string; position?: number; line?: number; column?: number })[];
  workflow?: {
    workflow_id: string;
    name: string;
    description: string;
    stream: string;
    enabled: boolean;
    version: string;
    pipeline: any[];
    metadata?: Record<string, any>;
  };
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
 * Validate a rule using the compiler API
 * @param request The compiler request with description, stream, and actors
 */
export async function validateWithCompiler(request: CompilerRequest): Promise<CompilerResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/compiler/validate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    });
  
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ message: `HTTP Error: ${response.status} ${response.statusText}` }));
      throw new Error(errorData.message || 'Failed to validate with compiler');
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

/**
 * Deploy a compiled workflow to the workflows API
 * @param workflow The workflow object from compiler validation
 */
export interface DeployWorkflowRequest {
  workflow_id: string;
  name: string;
  description: string;
  stream: string;
  enabled: boolean;
  version: string;
  pipeline: any[];
  metadata?: Record<string, any>;
}

export interface DeployWorkflowResponse {
  success: boolean;
  message?: string;
  workflow?: any;
  errors?: string[];
}

export async function deployWorkflow(workflow: DeployWorkflowRequest): Promise<DeployWorkflowResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/workflows`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(workflow),
    });
  
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ message: `HTTP Error: ${response.status} ${response.statusText}` }));
      throw new Error(errorData.message || 'Failed to deploy workflow');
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
 * Fetch all workflows from the API
 */
export interface WorkflowItem {
  workflow_id: string;
  name: string;
  description: string;
  stream: string;
  enabled: boolean;
  version: string;
  pipeline: any[];
  metadata?: {
    workspace_structure?: {
      id: string;
      title: string;
      description: string;
      nodes: any[];
      edges: any[];
      layout: {
        position: { x: number; y: number };
        size: { width: number; height: number };
      };
      rules: any[];
    };
    [key: string]: any;
  };
}

export interface WorkflowsResponse {
  success: boolean;
  data: WorkflowItem[];
}

export async function fetchWorkflows(): Promise<WorkflowsResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/workflows`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });
  
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ message: `HTTP Error: ${response.status} ${response.statusText}` }));
      throw new Error(errorData.message || 'Failed to fetch workflows');
    }
    
    return response.json();
  } catch (error) {
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new Error(`Cannot connect to backend at ${API_BASE_URL}.`);
    }
    throw error;
  }
}

// AI Actor Generator Types and Functions
export interface AIActorGeneratorRequest {
  question: string;
  actorType: string;
  context: {
    database: {
      type: string;
      host: string;
      port: number;
      database: string;
      username: string;
      password: string;
    };
  };
  desiredActorId: string;
}

export interface AIActorGeneratorResponse {
  success: boolean;
  actor: {
    actor_id: string;
    type: string;
    description: string;
    config: Record<string, unknown>;
    input_schema: Record<string, unknown>;
    output_schema: Record<string, unknown>;
  };
  validation: {
    valid: boolean;
    errors: string[];
    warnings: string[];
    suggestions: string[];
  };
  metadata: {
    tokensUsed: number;
    generationTime: number;
    model: string;
    provider: string;
    databaseType: string;
    tablesIntrospected: number;
  };
}

/**
 * Generate an actor using AI from a natural language question
 */
export async function generateActorWithAI(
  apiUrl: string,
  request: AIActorGeneratorRequest
): Promise<AIActorGeneratorResponse> {
  try {
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ 
        message: `HTTP Error: ${response.status} ${response.statusText}` 
      }));
      throw new Error(errorData.message || 'Failed to generate actor with AI');
    }

    return response.json();
  } catch (error) {
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new Error(`Cannot connect to AI actor generator at ${apiUrl}.`);
    }
    throw error;
  }
}

// Scheduled Streams Types and Functions
export interface CreateScheduledStreamRequest {
  schedule_id: string;
  actor_id: string;
  stream_id: string;
  interval: number;
  enabled: boolean;
  actor_params?: Record<string, any>;
  push_mode?: 'individual' | 'batch';
  max_consecutive_failures?: number;
  description?: string;
  enable_deduplication?: boolean;
  deduplication_ttl?: number;
}

export interface CreateScheduledStreamResponse {
  success: boolean;
  data?: any;
  message?: string;
  errors?: string[];
}

/**
 * Create a scheduled stream to periodically execute an actor
 */
export async function createScheduledStream(
  request: CreateScheduledStreamRequest
): Promise<CreateScheduledStreamResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/scheduled-streams`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(request),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ 
        message: `HTTP Error: ${response.status} ${response.statusText}` 
      }));
      throw new Error(errorData.message || 'Failed to create scheduled stream');
    }

    return response.json();
  } catch (error) {
    if (error instanceof TypeError && error.message.includes('fetch')) {
      throw new Error(`Cannot connect to backend at ${API_BASE_URL}.`);
    }
    throw error;
  }
}
