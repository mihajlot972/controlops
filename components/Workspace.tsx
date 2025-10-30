'use client';

import React, { useCallback, useState, useRef, useEffect } from 'react';
import {
  ReactFlow,
  Node,
  Edge,
  addEdge,
  Connection,
  useNodesState,
  useEdgesState,
  Controls,
  Background,
  ReactFlowProvider,
  NodeTypes,
  Handle,
  Position,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { Database, MessageSquare, Phone, MessageCircle, User, X, Maximize2, CheckCircle2, XCircle, Loader2, AlertTriangle } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { PaletteItem } from './Palette';
import { createDTO, createStream, startConsumer, validateWithCompiler, deployWorkflow, fetchDTO, createScheduledStream, type ActorItem, type CompilerResponse, type DeployWorkflowResponse, type StreamItem } from '../lib/api';
import { DATABASE_CONFIG, AI_ACTOR_GENERATOR_URL } from '../lib/config';

// Custom Rule Node Component
const RuleNode = ({ data, id }: { data: any; id: string }) => {
  const [text, setText] = useState(data.text || '');
  const [validationResult, setValidationResult] = useState<CompilerResponse | null>(null);
  const [isValidating, setIsValidating] = useState(false);

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);
    data.onTextChange?.(id, e.target.value);
    setValidationResult(null); // Clear validation result on change
  };

  // Helper function to get stream from workspace
  const getWorkspaceStream = (): string | null => {
    // Debug: Log all nodes to see what we have
    console.log('Checking for streams in workspace. All nodes:', data.workspaceNodes?.map((n: Node) => ({
      id: n.id,
      type: n.type,
      dataType: n.data.type,
      streamId: n.data.streamId,
      originalId: n.data.originalId,
      isConnected: n.data.isConnected
    })));

    // First, look for dynamic streams that were created and have streamId
    const dynamicStreams = data.workspaceNodes?.filter((n: Node) => 
      n.type === 'stream' && n.data.streamId && n.data.isConnected
    );
    
    console.log('Found dynamic streams:', dynamicStreams?.length);
    
    if (dynamicStreams && dynamicStreams.length > 0) {
      console.log('Using dynamic stream:', dynamicStreams[0].data.streamId);
      return dynamicStreams[0].data.streamId;
    }
    
    // Fallback: look for regular stream nodes (pre-existing streams, not generic)
    const regularStreams = data.workspaceNodes?.filter((n: Node) => 
      n.type === 'stream' && n.data.originalId && n.data.originalId !== 'generic-stream'
    );
    
    console.log('Found regular streams:', regularStreams?.length);
    
    if (regularStreams && regularStreams.length > 0) {
      console.log('Using regular stream:', regularStreams[0].data.originalId);
      return regularStreams[0].data.originalId;
    }
    
    console.log('No streams found in workspace');
    return null;
  };

  // Helper function to get actors mapping from workspace
  const getWorkspaceActors = (): Record<string, string> => {
    const actorNodes = data.workspaceNodes?.filter((n: Node) => 
      n.data.type === 'actor' && n.data.originalId
    );
    
    const actorsMap: Record<string, string> = {};
    
    actorNodes?.forEach((node: Node) => {
      const actorId = node.data.originalId;
      // Extract simple name from actor_id (e.g., "sms.sendMessage" -> "sms")
      const simpleName = actorId.split('.')[0];
      actorsMap[simpleName] = actorId;
    });
    
    return actorsMap;
  };

  const handleValidate = async () => {
    if (!text.trim()) {
      setValidationResult({
        success: false,
        valid: false,
        errors: ['Rule cannot be empty.'],
      });
      return;
    }
    
    // Get stream from workspace
    const stream = getWorkspaceStream();
    if (!stream) {
      setValidationResult({
        success: false,
        valid: false,
        errors: ['No stream found in workspace. Add a stream node first.'],
      });
      return;
    }
    
    // Get actors from workspace
    const actors = getWorkspaceActors();
    
    setIsValidating(true);
    setValidationResult(null);
    
    try {
      const result = await validateWithCompiler({
        description: text,
        stream: stream,
        actors: actors
      });
      
      setValidationResult(result);
    } catch (error: any) {
      // Handle both Error objects and API error responses
      let errorMessages: string[] = ['An unknown error occurred'];
      
      if (error instanceof Error) {
        errorMessages = [error.message];
      } else if (error?.message) {
        // Handle cases where error.message is an array or string
        errorMessages = Array.isArray(error.message) ? error.message : [error.message];
      }
      
      setValidationResult({
        success: false,
        valid: false,
        errors: errorMessages,
      });
    } finally {
      setIsValidating(false);
    }
  };

  return (
    <div className="bg-white border-2 border-blue-400 rounded-lg p-3 min-w-[24rem] shadow-lg relative">
      {/* Input Handle */}
      <Handle
        type="target"
        position={Position.Left}
        className="w-3 h-3 bg-blue-400 border-2 border-white"
      />
      
      <div className="flex justify-between items-center mb-2">
        <div className="text-xs font-semibold text-blue-600">Rule</div>
        <button
          onClick={handleValidate}
          disabled={isValidating}
          className="bg-blue-500 hover:bg-blue-600 text-white text-xs font-bold py-1 px-3 rounded-md disabled:bg-gray-400 flex items-center gap-1.5"
        >
          {isValidating ? (
            <>
              <Loader2 className="w-3 h-3 animate-spin" />
              <span>Validating...</span>
            </>
          ) : (
            'Validate Rule'
          )}
        </button>
      </div>

      <textarea
        value={text}
        onChange={handleTextChange}
        placeholder="Enter natural language rule... e.g., 'Send SMS when user checks in after 3 PM'"
        className="w-full h-24 text-sm text-gray-900 placeholder-gray-500 border border-gray-200 rounded p-2 resize-none focus:outline-none focus:border-blue-400 bg-white"
      />
      
      {/* Output Handle */}
      <Handle
        type="source"
        position={Position.Right}
        className="w-3 h-3 bg-blue-400 border-2 border-white"
      />
      
      {/* Validation Result Display */}
      {validationResult && (
        <div className={`mt-2 p-2 rounded border text-xs ${
          validationResult.valid ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'
        }`}>
          <div className="flex items-center gap-2 font-semibold">
            {validationResult.valid ? (
              <CheckCircle2 className="w-4 h-4 text-green-600" />
            ) : (
              <XCircle className="w-4 h-4 text-red-600" />
            )}
            <p className={validationResult.valid ? 'text-green-800' : 'text-red-800'}>
              {validationResult.valid ? 'Validation Successful' : 'Validation Failed'}
            </p>
          </div>
          {validationResult.errors && validationResult.errors.length > 0 && (
            <ul className="mt-1 list-disc list-inside pl-2">
              {validationResult.errors.map((err, i) => (
                <li key={i} className="text-red-700">
                  {typeof err === 'string' ? err : err.message || JSON.stringify(err)}
                </li>
              ))}
            </ul>
          )}
          {validationResult.workflow && (
            <div className="mt-2">
              <p className="text-green-700 font-semibold mb-1">Generated Workflow:</p>
              <pre className="text-[11px] text-gray-800 bg-gray-100 p-2 rounded overflow-auto max-h-40">
                {JSON.stringify(validationResult.workflow, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// Standard Node Component (for actors)
const StandardNode = ({ data }: { data: any }) => {
  const [showPopup, setShowPopup] = useState(false);
  
  // Debug: Log when actor node is rendered
  useEffect(() => {
    if (data.type === 'actor') {
      console.log('Actor Node Data:', {
        id: data.originalId,
        has_input_schema: !!data.input_schema,
        has_output_schema: !!data.output_schema,
        output_schema: data.output_schema
      });
    }
  }, [data]);

  const getIcon = () => {
    switch (data.type) {
      case 'database':
        return <Database className="w-8 h-8" />;
      case 'eventQueue':
        return <MessageSquare className="w-8 h-8" />;
      case 'call':
        return <Phone className="w-8 h-8" />;
      case 'sms':
        return <MessageCircle className="w-8 h-8" />;
      case 'agent':
        return <User className="w-8 h-8" />;
      case 'actor':
        return <User className="w-8 h-8" />;
      default:
        return <Database className="w-8 h-8" />;
    }
  };

  const getColor = () => {
    switch (data.type) {
      case 'database':
        return 'text-green-600 border-green-400';
      case 'eventQueue':
        return 'text-purple-600 border-purple-400';
      case 'call':
        return 'text-blue-600 border-blue-400';
      case 'sms':
        return 'text-orange-600 border-orange-400';
      case 'agent':
      case 'actor':
        return 'text-indigo-600 border-indigo-400';
      default:
        return 'text-gray-600 border-gray-400';
    }
  };

  const getHandleColor = () => {
    switch (data.type) {
      case 'database':
        return 'bg-green-400';
      case 'eventQueue':
        return 'bg-purple-400';
      case 'call':
        return 'bg-blue-400';
      case 'sms':
        return 'bg-orange-400';
      case 'agent':
      case 'actor':
        return 'bg-indigo-400';
      default:
        return 'bg-gray-400';
    }
  };

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowPopup(!showPopup);
  };

  return (
    <div className="relative">
      <div 
        className={`bg-white border-2 rounded-lg p-3 shadow-lg relative ${getColor()} cursor-pointer hover:shadow-xl transition-shadow`}
        onClick={handleClick}
      >
        {/* Input Handle */}
        <Handle
          type="target"
          position={Position.Left}
          className={`w-3 h-3 border-2 border-white ${getHandleColor()}`}
        />
        
        <div className="flex flex-col items-center gap-2">
          {getIcon()}
          <span className="text-xs font-semibold">{data.label}</span>
        </div>
        
        {/* Output Handle */}
        <Handle
          type="source"
          position={Position.Right}
          className={`w-3 h-3 border-2 border-white ${getHandleColor()}`}
        />
      </div>

      {/* Info Popup */}
      {showPopup && data.type === 'actor' && (
        <div className="absolute top-full left-1/2 transform -translate-x-1/2 mt-2 bg-white border-2 border-indigo-400 rounded-lg shadow-2xl p-3 min-w-[300px] max-w-[450px] z-50 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex justify-between items-start mb-2">
            <h4 className="text-sm font-bold text-indigo-700">Actor Details</h4>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowPopup(false);
              }}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-3 text-xs max-h-[400px] overflow-y-auto">
            <div>
              <span className="font-semibold text-gray-700">ID:</span>
              <p className="text-indigo-600 font-mono text-[11px] bg-indigo-50 p-1 rounded mt-1">{data.originalId}</p>
            </div>
            {data.description && (
              <div>
                <span className="font-semibold text-gray-700">Description:</span>
                <p className="text-gray-600 mt-1">{data.description}</p>
              </div>
            )}
            {data.actorType && (
              <div>
                <span className="font-semibold text-gray-700">Type:</span>
                <span className="text-gray-600 ml-2">{data.actorType}</span>
              </div>
            )}
            
            {/* Input Schema */}
            {data.input_schema?.properties && (
              <div className="border-t border-indigo-200 pt-2">
                <span className="font-semibold text-indigo-700 block mb-2">Input Schema:</span>
                <div className="space-y-1.5 bg-indigo-50 p-2 rounded">
                  {Object.entries(data.input_schema.properties).map(([key, schema]: [string, any]) => (
                    <div key={key} className="flex items-start gap-2">
                      <span className="font-mono text-[11px] text-indigo-700 font-semibold">{key}</span>
                      <div className="flex-1">
                        <span className="text-[10px] text-gray-600 bg-white px-1.5 py-0.5 rounded border border-gray-200">
                          {schema.type || 'any'}
                        </span>
                        {data.input_schema.required?.includes(key) && (
                          <span className="text-[10px] text-red-600 ml-1 font-semibold">*</span>
                        )}
                        {schema.description && (
                          <p className="text-[10px] text-gray-500 mt-0.5">{schema.description}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {/* Output Schema */}
            {data.output_schema && (
              <div className="border-t border-indigo-200 pt-2">
                <span className="font-semibold text-green-700 block mb-2">Output Schema:</span>
                {data.output_schema.properties ? (
                  // Object schema with properties
                  <div className="space-y-1.5 bg-green-50 p-2 rounded">
                    {Object.entries(data.output_schema.properties).map(([key, schema]: [string, any]) => (
                      <div key={key} className="flex items-start gap-2">
                        <span className="font-mono text-[11px] text-green-700 font-semibold">{key}</span>
                        <div className="flex-1">
                          <span className="text-[10px] text-gray-600 bg-white px-1.5 py-0.5 rounded border border-gray-200">
                            {schema.type || 'any'}
                          </span>
                          {data.output_schema.required?.includes(key) && (
                            <span className="text-[10px] text-red-600 ml-1 font-semibold">*</span>
                          )}
                          {schema.description && (
                            <p className="text-[10px] text-gray-500 mt-0.5">{schema.description}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : data.output_schema.items?.properties ? (
                  // Array schema with items.properties
                  <div className="bg-green-50 p-2 rounded">
                    <div className="text-[10px] text-green-700 font-semibold mb-2 flex items-center gap-1">
                      <span className="bg-white px-1.5 py-0.5 rounded border border-green-200">
                        {data.output_schema.type || 'array'}
                      </span>
                      <span>of objects:</span>
                    </div>
                    <div className="space-y-1.5 bg-white p-2 rounded border border-green-200">
                      {Object.entries(data.output_schema.items.properties).map(([key, schema]: [string, any]) => (
                        <div key={key} className="flex items-start gap-2">
                          <span className="font-mono text-[11px] text-green-700 font-semibold">{key}</span>
                          <div className="flex-1">
                            <span className="text-[10px] text-gray-600 bg-gray-50 px-1.5 py-0.5 rounded border border-gray-200">
                              {schema.type || 'any'}
                            </span>
                            {data.output_schema.items.required?.includes(key) && (
                              <span className="text-[10px] text-red-600 ml-1 font-semibold">*</span>
                            )}
                            {schema.description && (
                              <p className="text-[10px] text-gray-500 mt-0.5">{schema.description}</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  // Fallback: show raw JSON
                  <div className="bg-green-50 p-2 rounded">
                    <pre className="text-[10px] text-gray-600 font-mono overflow-auto max-h-32">
                      {JSON.stringify(data.output_schema, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// Generic SQL Server Node Component
const GenericSqlServerNode = ({ data, id }: { data: any; id: string }) => {
  const [showConfig, setShowConfig] = useState(false);
  const [configPrompt, setConfigPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isConfigured, setIsConfigured] = useState(data.isConfigured || false);
  const [generatedActorId, setGeneratedActorId] = useState(data.generatedActorId || '');
  const [showContextMenu, setShowContextMenu] = useState(false);

  const handleConfigSubmit = async () => {
    if (!configPrompt.trim()) return;
    
    setIsGenerating(true);
    try {
      // Generate a unique actor ID based on the prompt
      const timestamp = Date.now();
      const actorId = `sqlserver.query_${timestamp}`;
      
      // Step 1: Call the AI actor generator API
      console.log('Step 1: Calling AI Actor Generator...');
      const aiResponse = await fetch(AI_ACTOR_GENERATOR_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: configPrompt,
          actorType: 'db',
          context: {
            database: DATABASE_CONFIG
          },
          desiredActorId: actorId
        })
      });

      if (!aiResponse.ok) {
        const errorData = await aiResponse.json().catch(() => ({}));
        console.error('Failed to generate actor with AI:', aiResponse.status, errorData);
        alert(`Failed to generate actor: ${errorData.message || aiResponse.statusText}`);
        return;
      }

      const aiResult = await aiResponse.json();
      console.log('AI Actor Generator response:', aiResult);

      if (!aiResult.success || !aiResult.actor) {
        alert('AI Actor Generator did not return a valid actor');
        return;
      }

      // Step 2: Create the actor via the actors API
      console.log('Step 2: Creating actor via actors API...');
      const createActorResponse = await fetch('http://localhost:3000/api/actors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(aiResult.actor)
      });

      if (!createActorResponse.ok) {
        const errorData = await createActorResponse.json().catch(() => ({}));
        console.error('Failed to create actor:', createActorResponse.status, errorData);
        alert(`Failed to create actor: ${errorData.message || createActorResponse.statusText}`);
        return;
      }

      const createActorResult = await createActorResponse.json();
      console.log('Actor created successfully:', createActorResult);

      if (!createActorResult.success) {
        alert('Failed to create actor: ' + (createActorResult.message || 'Unknown error'));
        return;
      }

      // Step 3: Mark as configured and update node
      setIsConfigured(true);
      setGeneratedActorId(aiResult.actor.actor_id);
      
      // Notify parent that actor was created and update node data
      data.onConfigured?.(id, {
        ...createActorResult.data,
        isConfigured: true,
        generatedActorId: aiResult.actor.actor_id,
        configPrompt: configPrompt
      });
      
      setShowConfig(false);
      setConfigPrompt('');
      
      alert(`Actor "${aiResult.actor.actor_id}" created successfully!`);
    } catch (error) {
      console.error('Error in actor generation process:', error);
      alert('Failed to generate actor. Please check the console for details.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveToCustomObjects = () => {
    alert('Save to Custom Objects functionality coming soon!');
    setShowContextMenu(false);
  };

  // Close context menu when clicking outside
  React.useEffect(() => {
    const handleClickOutside = () => setShowContextMenu(false);
    if (showContextMenu) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [showContextMenu]);

  return (
    <div className="relative">
      {/* Configuration Field Above */}
      {showConfig && (
        <div 
          className="absolute bottom-full mb-2 left-0 w-64 bg-white border-2 border-blue-400 rounded-lg shadow-xl p-3 z-50"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="text-xs font-semibold text-gray-700 mb-2">Configure SQL Server</div>
          <textarea
            value={configPrompt}
            onChange={(e) => setConfigPrompt(e.target.value)}
            onClick={(e) => e.stopPropagation()}
            placeholder="e.g., Get all tickets from the ask table"
            className="w-full text-xs text-gray-900 border border-gray-300 rounded px-2 py-1.5 focus:outline-none focus:border-blue-400 resize-none"
            rows={3}
            autoFocus
          />
          <div className="flex gap-2 mt-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleConfigSubmit();
              }}
              disabled={!configPrompt.trim() || isGenerating}
              className="flex-1 bg-blue-500 hover:bg-blue-600 text-white text-xs font-bold py-1.5 px-3 rounded disabled:bg-gray-400 flex items-center justify-center gap-1"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span>Generating...</span>
                </>
              ) : (
                'Generate'
              )}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowConfig(false);
              }}
              className="bg-gray-300 hover:bg-gray-400 text-gray-700 text-xs font-bold py-1.5 px-3 rounded"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Node */}
      <div 
        className={`bg-white border-2 rounded-lg p-3 shadow-lg relative cursor-pointer hover:shadow-xl transition-all ${
          isConfigured 
            ? 'border-green-400 text-green-600' 
            : 'border-gray-400 border-dashed text-gray-600 hover:border-blue-400'
        }`}
        onClick={(e) => {
          e.stopPropagation();
          if (!isConfigured) {
            setShowConfig(!showConfig);
          }
        }}
      >
        <Handle
          type="target"
          position={Position.Left}
          className={`w-3 h-3 border-2 border-white ${isConfigured ? 'bg-green-400' : 'bg-gray-400'}`}
        />
        <div className="flex flex-col items-center gap-2">
          <Database className="w-8 h-8" />
          <span className="text-xs font-semibold whitespace-nowrap">{data.label}</span>
          {isConfigured ? (
            <div className="flex flex-col items-center gap-1">
              <span className="text-[10px] text-green-600 font-semibold">✓ Configured</span>
              <button
                onMouseDown={(e) => {
                  e.stopPropagation();
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  setShowContextMenu(!showContextMenu);
                }}
                className="nodrag nopan text-[9px] text-blue-500 hover:text-blue-700 underline"
              >
                View Details
              </button>
            </div>
          ) : (
            <span className="text-[10px] text-gray-500 italic">Configure me</span>
          )}
        </div>
        
        {/* Enhanced draggable handle on the right - larger and more visible when configured */}
        {isConfigured ? (
          <div className="absolute top-1/2 -right-3 transform -translate-y-1/2 flex items-center">
            <Handle
              type="source"
              position={Position.Right}
              className="w-5 h-5 border-3 border-white bg-blue-500 shadow-lg animate-pulse hover:animate-none hover:scale-110 transition-transform cursor-pointer"
              style={{ 
                borderRadius: '50%',
                boxShadow: '0 0 0 3px rgba(59, 130, 246, 0.3), 0 0 10px rgba(59, 130, 246, 0.5)'
              }}
            />
            {/* Visual connecting line */}
            <div className="absolute -left-2 w-2 h-0.5 bg-gradient-to-r from-green-400 to-blue-500" />
          </div>
        ) : (
          <Handle
            type="source"
            position={Position.Right}
            className="w-3 h-3 border-2 border-white bg-gray-400"
          />
        )}
      </div>

      {/* Details Panel - Only shown when configured and View Details is clicked */}
      {showContextMenu && isConfigured && (
        <div 
          className="absolute bottom-full mb-2 left-1/2 transform -translate-x-1/2 nodrag nopan bg-white border-2 border-green-400 rounded-lg shadow-2xl p-3 w-72 z-50 animate-in fade-in slide-in-from-bottom-2 duration-200"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex justify-between items-start mb-2">
            <div className="text-xs font-semibold text-green-700">Configuration Details</div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowContextMenu(false);
              }}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
          
          <div className="mb-3">
            <div className="text-[10px] font-semibold text-gray-600 mb-1">Description:</div>
            <div className="text-xs text-gray-700 bg-gray-50 p-2 rounded border border-gray-200 max-h-24 overflow-y-auto">
              {data.configPrompt || 'No description available'}
            </div>
          </div>
          
          <button
            onClick={handleSaveToCustomObjects}
            className="w-full bg-green-500 hover:bg-green-600 text-white text-xs font-bold py-2 px-3 rounded flex items-center justify-center gap-2 transition-colors"
          >
            <Database className="w-4 h-4" />
            <span>Save to My Custom Objects</span>
          </button>
        </div>
      )}
    </div>
  );
};

// Stream Node Component
const StreamNode = ({ data }: { data: any }) => {
  const [showPopup, setShowPopup] = useState(false);
  const [dtoSchema, setDtoSchema] = useState<any>(null);
  const [isLoadingDTO, setIsLoadingDTO] = useState(false);

  const getStyles = () => {
    if (data.error) {
      return {
        border: 'border-red-400',
        bg: 'bg-red-50',
        text: 'text-red-600',
        icon: <XCircle className="w-8 h-8" />
      };
    } else if (data.isProcessing) {
      return {
        border: 'border-blue-400',
        bg: 'bg-blue-50',
        text: 'text-blue-600',
        icon: <Loader2 className="w-8 h-8 animate-spin" />
      };
    } else if (data.isConnected || data.isPreExisting) {
      return {
        border: 'border-green-400',
        bg: 'bg-green-50',
        text: 'text-green-600',
        icon: <CheckCircle2 className="w-8 h-8" />
      };
    } else {
      // Unconnected - waiting for actor (only for generic streams)
      return {
        border: 'border-yellow-400 animate-pulse',
        bg: 'bg-yellow-50',
        text: 'text-yellow-600',
        icon: <MessageSquare className="w-8 h-8" />
      };
    }
  };

  const styles = getStyles();

  const handleClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const canShowPopup = data.isConnected || data.isPreExisting || data.originalId !== 'generic-stream';
    
    if (canShowPopup) {
      setShowPopup(!showPopup);
      
      // Fetch DTO schema if we don't have it yet and the stream has a DTO
      if (!showPopup && !dtoSchema && data.dtoId) {
        setIsLoadingDTO(true);
        try {
          const dtoResponse = await fetchDTO(data.dtoId);
          setDtoSchema(dtoResponse.data.schema);
        } catch (error) {
          console.error('Failed to fetch DTO schema:', error);
        } finally {
          setIsLoadingDTO(false);
        }
      }
    }
  };

  return (
    <div className="relative">
      <div 
        className={`bg-white border-2 rounded-lg p-3 shadow-lg relative ${styles.border} ${
          (data.isConnected || data.isPreExisting || data.originalId !== 'generic-stream') ? 'cursor-pointer hover:shadow-xl transition-shadow' : ''
        }`}
        onClick={handleClick}
      >
        {/* Input Handle - Left side for actor connection */}
        <Handle
          type="target"
          position={Position.Left}
          className={`w-3 h-3 border-2 border-white ${(data.isConnected || data.isPreExisting) ? 'bg-green-400' : 'bg-yellow-400'}`}
        />
        
        <div className={`flex flex-col items-center gap-2 ${styles.bg} rounded p-2`}>
          <div className={styles.text}>
            {styles.icon}
          </div>
          <span className="text-sm font-bold">{data.label}</span>
          
          {/* Show status messages */}
          {data.error && (
            <span className="text-[11px] text-red-700 font-semibold text-center max-w-[150px]">{data.error}</span>
          )}
          {data.isProcessing && (
            <span className="text-[11px] text-blue-700 font-semibold text-center">Processing Queue</span>
          )}
          {!data.isConnected && !data.isPreExisting && !data.isProcessing && !data.error && data.originalId === 'generic-stream' && (
            <span className="text-[11px] text-yellow-700 font-semibold text-center">Waiting for input</span>
          )}
          {(data.isConnected || data.isPreExisting) && data.originalId === 'generic-stream' && (
            <span className="text-[11px] text-green-700 font-semibold text-center">Processing queue</span>
          )}
          
          {/* Only show stream ID for pre-existing streams (not generic or dynamically created) */}
          {data.isPreExisting && data.originalId && data.originalId !== 'generic-stream' && (
            <span className="text-[10px] text-gray-600 font-mono">{data.originalId}</span>
          )}
        </div>
        
        {/* Output Handle - Right side */}
        <Handle
          type="source"
          position={Position.Right}
          className={`w-3 h-3 border-2 border-white ${(data.isConnected || data.isPreExisting) ? 'bg-green-400' : 'bg-yellow-400'}`}
        />
      </div>

      {/* Info Popup */}
      {showPopup && (data.isConnected || data.isPreExisting || data.originalId !== 'generic-stream') && (
        <div className="absolute top-full left-1/2 transform -translate-x-1/2 mt-2 bg-white border-2 border-green-400 rounded-lg shadow-2xl p-3 min-w-[320px] max-w-[450px] z-50 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex justify-between items-start mb-2">
            <h4 className="text-sm font-bold text-green-700">Stream Details</h4>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowPopup(false);
              }}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-2 text-xs max-h-[400px] overflow-y-auto">
            <div>
              <span className="font-semibold text-gray-700">Stream ID:</span>
              <p className="text-green-600 font-mono text-[11px] bg-green-50 p-1 rounded mt-1">
                {data.streamId || data.originalId}
              </p>
            </div>
            {data.description && (
              <div>
                <span className="font-semibold text-gray-700">Description:</span>
                <p className="text-gray-600 mt-1">{data.description}</p>
              </div>
            )}
            <div>
              <span className="font-semibold text-gray-700">Status:</span>
              <span className={`ml-2 px-2 py-0.5 rounded text-[10px] font-semibold ${
                (data.isConnected || data.isPreExisting) ? 'bg-green-100 text-green-700' :
                data.isProcessing ? 'bg-blue-100 text-blue-700' :
                data.error ? 'bg-red-100 text-red-700' :
                'bg-yellow-100 text-yellow-700'
              }`}>
                {(data.isConnected || data.isPreExisting) ? 'Ready' :
                 data.isProcessing ? 'Processing' :
                 data.error ? 'Error' :
                 'Waiting'}
              </span>
            </div>
            {data.batch_size && (
              <div>
                <span className="font-semibold text-gray-700">Batch Size:</span>
                <span className="text-gray-600 ml-2">{data.batch_size}</span>
              </div>
            )}
            
            {/* Event Structure - DTO Schema */}
            {data.dtoId && (
              <div className="border-t border-green-200 pt-2 mt-2">
                <span className="font-semibold text-green-700 block mb-2">Event Structure:</span>
                {isLoadingDTO ? (
                  <div className="flex items-center justify-center p-2">
                    <Loader2 className="w-4 h-4 animate-spin text-green-600" />
                    <span className="ml-2 text-xs text-gray-600">Loading schema...</span>
                  </div>
                ) : dtoSchema?.properties ? (
                  <div className="space-y-1.5 bg-green-50 p-2 rounded">
                    {Object.entries(dtoSchema.properties).map(([key, schema]: [string, any]) => (
                      <div key={key} className="flex items-start gap-2">
                        <span className="font-mono text-[11px] text-green-700 font-semibold">{key}</span>
                        <div className="flex-1">
                          <span className="text-[10px] text-gray-600 bg-white px-1.5 py-0.5 rounded border border-gray-200">
                            {schema.type || 'any'}
                          </span>
                          {dtoSchema.required?.includes(key) && (
                            <span className="text-[10px] text-red-600 ml-1 font-semibold">*</span>
                          )}
                          {schema.description && (
                            <p className="text-[10px] text-gray-500 mt-0.5">{schema.description}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : dtoSchema ? (
                  <div className="bg-green-50 p-2 rounded">
                    <pre className="text-[10px] text-gray-600 font-mono overflow-auto max-h-32">
                      {JSON.stringify(dtoSchema, null, 2)}
                    </pre>
                  </div>
                ) : (
                  <p className="text-xs text-gray-500 italic">No schema available</p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const nodeTypes: NodeTypes = {
  standard: StandardNode,
  rule: RuleNode,
  stream: StreamNode,
  genericSqlServer: GenericSqlServerNode,
};

interface WorkspaceProps {
  id: string;
  title: string;
  position: { x: number; y: number };
  size: { width: number; height: number };
  onPositionChange: (id: string, position: { x: number; y: number }) => void;
  onSizeChange: (id: string, size: { width: number; height: number }) => void;
  onClose: (id: string) => void;
  description: string;
  onDescriptionChange: (id: string, description: string) => void;
  actors: ActorItem[];
  initialNodes?: any[];
  initialEdges?: any[];
  workflowId?: string;
}

export const Workspace: React.FC<WorkspaceProps> = ({
  id,
  title,
  position,
  size,
  onPositionChange,
  onSizeChange,
  onClose,
  description,
  onDescriptionChange,
  actors,
  initialNodes = [],
  initialEdges = [],
  workflowId,
}) => {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [deployResults, setDeployResults] = useState<Array<DeployWorkflowResponse & { ruleText?: string }>>([]);
  const [isDeploying, setIsDeploying] = useState(false);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  // Initialize nodes and edges from workflow metadata
  useEffect(() => {
    if (!isInitialized && initialNodes.length > 0) {
      // Convert stored node data back to React Flow nodes with proper handlers
      const convertedNodes = initialNodes.map(node => ({
        ...node,
        data: {
          ...node.data,
          // Re-add handlers for rule nodes
          onTextChange: node.type === 'rule' ? handleRuleTextChange : undefined,
          workspaceNodes: node.type === 'rule' ? nodes : undefined,
          workspaceActors: node.type === 'rule' ? actors : undefined,
        },
      }));
      
      setNodes(convertedNodes);
      setEdges(initialEdges);
      setIsInitialized(true);
    }
  }, [isInitialized, initialNodes, initialEdges, setNodes, setEdges, actors]);

  const onConnect = useCallback(
    (params: Connection) => {
      // Add the edge first
      setEdges((eds) => addEdge(params, eds));

      // Check if this is an actor-to-stream connection
      const sourceNode = nodes.find(n => n.id === params.source);
      const targetNode = nodes.find(n => n.id === params.target);

      if (sourceNode && targetNode) {
        // Check if connecting an actor to a stream
        if (sourceNode.data.type === 'actor' && targetNode.type === 'stream') {
          const actorId = sourceNode.data.originalId;
          if (actorId && !targetNode.data.isConnected && !targetNode.data.isProcessing) {
            createDynamicStream(actorId, targetNode.id);
          }
        }
      }
    },
    [setEdges, nodes, actors]
  );

  // Keep rule nodes updated with current workspace state
  // Use a ref to track the previous nodes state to avoid infinite loops
  const prevNodesRef = useRef<Node[]>([]);
  
  useEffect(() => {
    // Create a simplified comparison key based on node states that matter
    const currentNodesKey = nodes.map(n => ({
      id: n.id,
      type: n.type,
      streamId: n.data.streamId,
      isConnected: n.data.isConnected,
      originalId: n.data.originalId
    }));
    
    const prevNodesKey = prevNodesRef.current.map(n => ({
      id: n.id,
      type: n.type,
      streamId: n.data.streamId,
      isConnected: n.data.isConnected,
      originalId: n.data.originalId
    }));
    
    // Only update if the nodes have actually changed in a meaningful way
    const hasChanged = JSON.stringify(currentNodesKey) !== JSON.stringify(prevNodesKey);
    
    if (hasChanged) {
      prevNodesRef.current = nodes;
      
      // Update all rule nodes with current workspace state
      setNodes((nds) =>
        nds.map((node) =>
          node.type === 'rule'
            ? {
                ...node,
                data: {
                  ...node.data,
                  workspaceNodes: nds,
                  workspaceActors: actors,
                },
              }
            : node
        )
      );
    }
  }, [nodes, actors, setNodes]);

  // Handle dragging the workspace
  const handleMouseDown = (e: React.MouseEvent) => {
    if (!workspaceRef.current || isResizing) return;
    
    const rect = workspaceRef.current.getBoundingClientRect();
    setDragOffset({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
    setIsDragging(true);
    e.preventDefault();
  };

  // Handle resizing
  const handleResizeMouseDown = (e: React.MouseEvent) => {
    setIsResizing(true);
    e.stopPropagation();
    e.preventDefault();
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging && !isResizing) {
        const newPosition = {
          x: e.clientX - dragOffset.x,
          y: e.clientY - dragOffset.y,
        };
        onPositionChange(id, newPosition);
      } else if (isResizing && workspaceRef.current) {
        const rect = workspaceRef.current.getBoundingClientRect();
        const newWidth = Math.max(300, e.clientX - rect.left);
        const newHeight = Math.max(200, e.clientY - rect.top);
        onSizeChange(id, { width: newWidth, height: newHeight });
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setIsResizing(false);
    };

    if (isDragging || isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, isResizing, dragOffset, id, onPositionChange, onSizeChange]);

  // Handle drop from palette
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    
    try {
      const itemData = JSON.parse(e.dataTransfer.getData('application/json')) as PaletteItem;
      if (!workspaceRef.current) return;

      const rect = workspaceRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left - 100; // Offset for centering
      const y = e.clientY - rect.top - 150; // Account for header

      let nodeType = 'standard';
      if (itemData.type === 'rule') {
        nodeType = 'rule';
      } else if (itemData.type === 'stream') {
        nodeType = 'stream';
      } else if (itemData.id === 'generic-sqlserver') {
        nodeType = 'genericSqlServer'; // Use special node type for generic SQL Server
      } else if (itemData.type === 'actor') {
        nodeType = 'standard'; // actors use standard node type
      }

      // Find actor details if this is an actor node
      const actorDetails = itemData.type === 'actor' 
        ? actors.find(a => a.actor_id === itemData.id)
        : null;

      // Check if this is a pre-existing stream (not generic-stream)
      const isPreExistingStream = itemData.type === 'stream' && itemData.id !== 'generic-stream';
      
      // Get stream metadata from drag data
      const streamDTO = (itemData as any).streamDTO;
      const streamBatchSize = (itemData as any).streamBatchSize;

      const newNode: Node = {
        id: uuidv4(),
        type: nodeType,
        position: { x, y },
        data: {
          label: itemData.label,
          type: itemData.type,
          originalId: itemData.id, // Store original ID (actor_id or stream_id)
          text: itemData.type === 'rule' ? '' : undefined,
          onTextChange: itemData.type === 'rule' ? handleRuleTextChange : undefined,
          // Rule-specific data
          workspaceNodes: itemData.type === 'rule' ? nodes : undefined,
          workspaceActors: itemData.type === 'rule' ? actors : undefined,
          // Actor-specific data
          description: actorDetails?.description,
          actorType: actorDetails?.type,
          input_schema: actorDetails?.input_schema,
          output_schema: actorDetails?.output_schema,
          // Stream-specific data
          isPreExisting: isPreExistingStream,
          isConnected: itemData.type === 'stream' && !isPreExistingStream ? false : undefined,
          isProcessing: itemData.type === 'stream' ? false : undefined,
          error: undefined,
          streamId: undefined,
          dtoId: streamDTO, // Pass DTO ID for pre-existing streams
          batch_size: streamBatchSize, // Pass batch size for pre-existing streams
          // Generic SQL Server specific data
          onConfigured: itemData.id === 'generic-sqlserver' ? handleSqlServerConfigured : undefined,
          isConfigured: false,
          generatedActorId: '',
        },
      };

      setNodes((nds) => nds.concat(newNode));
    } catch (error) {
      console.error('Error parsing dropped data:', error);
    }
  };

  const handleRuleTextChange = (nodeId: string, text: string) => {
    setNodes((nds) =>
      nds.map((node) =>
        node.id === nodeId
          ? { ...node, data: { ...node.data, text } }
          : node
      )
    );
  };

  const handleSqlServerConfigured = (nodeId: string, actorData: any) => {
    setNodes((nds) =>
      nds.map((node) =>
        node.id === nodeId
          ? { 
              ...node,
              // Keep as genericSqlServer type to maintain custom UI
              data: { 
                ...node.data,
                type: 'actor', // Mark as actor type
                originalId: actorData.generatedActorId, // Update to actual actor ID
                isConfigured: true,
                generatedActorId: actorData.generatedActorId,
                configPrompt: actorData.configPrompt,
                actorData: actorData,
                // Add actor schema information
                description: actorData.description,
                actorType: actorData.type,
                input_schema: actorData.input_schema,
                output_schema: actorData.output_schema,
              } 
            }
          : node
      )
    );
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  // Helper function to generate DTO from actor's output schema
  const generateDTOFromActor = (actorId: string, outputSchema: any) => {
    // If the output schema is an array, extract the items schema for the DTO
    // DTOs represent single events/messages, not arrays
    let dtoSchema = outputSchema;
    
    if (outputSchema.type === 'array' && outputSchema.items) {
      // Extract the item schema - this represents a single event
      dtoSchema = outputSchema.items;
    }
    
    return {
      dto_id: `${actorId.replace(/\./g, '_')}_DTO`,
      description: `Auto-generated DTO for ${actorId}`,
      schema: dtoSchema
    };
  };

  // Helper function to update stream node state
  const updateStreamNode = (nodeId: string, updates: any) => {
    setNodes((nds) =>
      nds.map((node) =>
        node.id === nodeId
          ? { ...node, data: { ...node.data, ...updates } }
          : node
      )
    );
  };

  // Main function to create dynamic stream from actor connection
  const createDynamicStream = async (actorId: string, streamNodeId: string) => {
    try {
      // Update stream node to processing state
      updateStreamNode(streamNodeId, { isProcessing: true, error: undefined });

      // 1. Get actor details - check both actors list and nodes (for newly configured SQL Server)
      let actor = actors.find(a => a.actor_id === actorId);
      
      // If not found in actors list, check if it's a configured SQL Server node
      if (!actor) {
        const actorNode = nodes.find(n => n.data.originalId === actorId && n.data.actorData);
        if (actorNode && actorNode.data.actorData) {
          // Use the actor data from the configured node
          actor = {
            actor_id: actorNode.data.actorData.actor_id || actorId,
            type: actorNode.data.actorData.type,
            description: actorNode.data.actorData.description,
            config: actorNode.data.actorData.config,
            input_schema: actorNode.data.actorData.input_schema,
            output_schema: actorNode.data.actorData.output_schema,
          };
        }
      }
      
      if (!actor) {
        throw new Error(`Actor ${actorId} not found in actors list or configured nodes`);
      }

      if (!actor.output_schema) {
        throw new Error(`Actor ${actorId} has no output_schema`);
      }

      // 2. Generate DTO
      const dtoData = generateDTOFromActor(actorId, actor.output_schema)

      // 3. Create DTO via API
      console.log('Creating DTO:', dtoData);
      await createDTO(dtoData);

      // 4. Generate stream data
      const streamData = {
        stream_id: `${actorId}:stream`,
        stream_name: `${actorId.replace(/\./g, '_')}_stream`,
        dto: dtoData.dto_id,
        description: `Auto-generated stream for ${actorId}`,
        batch_size: 10,
        auto_create: true
      };

      // 5. Create stream via API
      console.log('Creating stream:', streamData);
      await createStream(streamData);

      // 6. Start consumer for the stream
      console.log('Starting consumer for stream:', streamData.stream_id);
      try {
        const consumerResult = await startConsumer(streamData.stream_id);
        console.log('Consumer started successfully:', consumerResult);
      } catch (consumerError) {
        console.warn('Failed to start consumer (stream still created):', consumerError);
        // Don't fail the entire operation if consumer start fails
        // The stream is still created and usable
      }

      // 7. Update node to show success
      updateStreamNode(streamNodeId, {
        isConnected: true,
        isProcessing: false,
        streamId: streamData.stream_id,
        label: `Stream: ${actorId}`,
        error: undefined
      });

      console.log('Stream created successfully:', streamData.stream_id);
    } catch (error) {
      console.error('Error creating dynamic stream:', error);
      // Show error in node
      updateStreamNode(streamNodeId, {
        isConnected: false,
        isProcessing: false,
        error: error instanceof Error ? error.message : 'Failed to create stream'
      });
    }
  };

  // Helper function to build workspace structure
  const buildWorkspaceStructure = () => {
    return {
      id,
      title,
      description,
      nodes: nodes.map(node => ({
        id: node.id,
        type: node.type,
        position: node.position,
        data: {
          label: node.data.label,
          type: node.data.type,
          originalId: node.data.originalId,
          text: node.data.text, // Rule text if it's a rule node
          streamId: node.data.streamId,
          isConnected: node.data.isConnected,
          description: node.data.description,
          actorType: node.data.actorType,
        },
      })),
      edges: edges.map(edge => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        sourceHandle: edge.sourceHandle,
        targetHandle: edge.targetHandle,
      })),
      layout: {
        position,
        size,
      },
      rules: nodes
        .filter(node => node.type === 'rule')
        .map(node => ({
          nodeId: node.id,
          text: node.data?.text || '',
          position: node.position,
        })),
    };
  };

  // Deploy all rule nodes in the workspace
  const handleDeployWorkspace = async () => {
    const ruleNodes = nodes.filter(node => node.type === 'rule');
    
    if (ruleNodes.length === 0) {
      setDeployResults([{
        success: false,
        errors: ['No rule nodes found in workspace. Add a rule to deploy.'],
        ruleText: '',
      }]);
      return;
    }

    setIsDeploying(true);
    setDeployResults([]);
    
    const results: Array<DeployWorkflowResponse & { ruleText?: string }> = [];
    
    // Build the workspace structure to include in each workflow
    const workspaceStructure = buildWorkspaceStructure();
    
    for (const node of ruleNodes) {
      const ruleText = node.data?.text?.trim();
      if (!ruleText) {
        results.push({
          success: false,
          errors: [`Rule node "${node.id}" is empty.`],
          ruleText: '',
        });
        continue;
      }
      
      try {
        // First, validate the rule to get the compiled workflow
        const stream = getWorkspaceStream();
        if (!stream) {
          results.push({
            success: false,
            errors: ['No stream found in workspace. Add a stream node first.'],
            ruleText,
          });
          continue;
        }
        
        const actorsMap = getWorkspaceActors();
        
        const validationResult = await validateWithCompiler({
          description: ruleText,
          stream: stream,
          actors: actorsMap
        });
        
        if (!validationResult.valid || !validationResult.workflow) {
          results.push({
            success: false,
            errors: validationResult.errors.map(err => 
              typeof err === 'string' ? err : err.message || JSON.stringify(err)
            ),
            ruleText,
          });
          continue;
        }
        
        // Add workspace structure to the workflow metadata
        const workflowWithStructure = {
          ...validationResult.workflow,
          metadata: {
            ...(validationResult.workflow.metadata || {}),
            workspace_structure: workspaceStructure,
          },
        };
        
        // Deploy the validated workflow with workspace structure
        const deployResult = await deployWorkflow(workflowWithStructure);
        
        // If deployment successful, create scheduled streams for data objects that emit events
        if (deployResult.success) {
          // Only create schedules for actors that:
          // 1. Have an output_schema (produce events)
          // 2. Are connected to a stream (have outgoing edges to stream nodes)
          const actorNodes = nodes.filter((n: Node) => 
            n.data.type === 'actor' && 
            n.data.originalId && 
            n.data.output_schema
          );
          
          for (const actorNode of actorNodes) {
            // Check if this actor is connected to a stream
            const hasStreamConnection = edges.some(edge => 
              edge.source === actorNode.id && 
              nodes.find(n => n.id === edge.target && n.type === 'stream')
            );
            
            if (!hasStreamConnection) {
              console.log(`Skipping schedule for ${actorNode.data.originalId} - not connected to stream`);
              continue;
            }
            
            try {
              const actorId = actorNode.data.originalId;
              const scheduleRequest = {
                schedule_id: `${actorId}-schedule`,
                actor_id: actorId,
                stream_id: `${actorId}:stream`,
                interval: 10000,
                enabled: true,
                actor_params: {},
                push_mode: 'individual' as const,
                max_consecutive_failures: 5,
                description: `Auto-generated schedule for ${actorId}`,
                enable_deduplication: true,
                deduplication_ttl: 900
              };
              
              await createScheduledStream(scheduleRequest);
              console.log(`Created schedule for ${actorId} - connected to stream`);
            } catch (schedError) {
              console.warn(`Failed to create schedule for ${actorNode.data.originalId}:`, schedError);
              // Don't fail the deployment if schedule creation fails
            }
          }
        }
        
        results.push({
          ...deployResult,
          ruleText,
        });
      } catch (error) {
        results.push({
          success: false,
          errors: [error instanceof Error ? error.message : 'Unknown deployment error'],
          ruleText,
        });
      }
    }
    
    setDeployResults(results);
    setIsDeploying(false);
  };

  // Helper function to get stream from workspace
  const getWorkspaceStream = (): string | null => {
    // First, look for dynamic streams that were created and have streamId
    const dynamicStreams = nodes.filter((n: Node) => 
      n.type === 'stream' && n.data.streamId && n.data.isConnected
    );
    
    if (dynamicStreams && dynamicStreams.length > 0) {
      return dynamicStreams[0].data.streamId;
    }
    
    // Fallback: look for regular stream nodes (pre-existing streams, not generic)
    const regularStreams = nodes.filter((n: Node) => 
      n.type === 'stream' && n.data.originalId && n.data.originalId !== 'generic-stream'
    );
    
    if (regularStreams && regularStreams.length > 0) {
      return regularStreams[0].data.originalId;
    }
    
    return null;
  };

  // Helper function to get actors mapping from workspace
  const getWorkspaceActors = (): Record<string, string> => {
    const actorNodes = nodes.filter((n: Node) => 
      n.data.type === 'actor' && n.data.originalId
    );
    
    const actorsMap: Record<string, string> = {};
    
    actorNodes?.forEach((node: Node) => {
      const actorId = node.data.originalId;
      // Extract simple name from actor_id (e.g., "sms.sendMessage" -> "sms")
      const simpleName = actorId.split('.')[0];
      actorsMap[simpleName] = actorId;
    });
    
    return actorsMap;
  };

  return (
    <div
      ref={workspaceRef}
      className={`absolute bg-white border border-gray-300 rounded-lg shadow-lg overflow-hidden ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
      style={{
        left: position.x,
        top: position.y,
        width: size.width,
        height: size.height,
      }}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
    >
      {/* Header */}
      <div
        className="bg-gray-100 border-b border-gray-300 p-3 flex justify-between items-center cursor-grab"
        onMouseDown={handleMouseDown}
      >
        <h3 className="text-sm font-semibold text-gray-700 select-none">{title}</h3>
        <div className="flex items-center gap-2">
          <button
            onClick={handleDeployWorkspace}
            disabled={isDeploying}
            className="bg-green-500 hover:bg-green-600 text-white text-xs font-bold py-1 px-3 rounded-md disabled:bg-gray-400 flex items-center gap-1.5"
          >
            {isDeploying ? (
              <>
                <Loader2 className="w-3 h-3 animate-spin" />
                <span>Deploying...</span>
              </>
            ) : (
              'Deploy Workspace'
            )}
          </button>
          <button
            onClick={() => onClose(id)}
            className="text-gray-500 hover:text-red-500 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* React Flow Area */}
      <div className="flex-1" style={{ height: size.height - 120 }}>
        <ReactFlowProvider>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            nodeTypes={nodeTypes}
            fitView
            attributionPosition="bottom-left"
            nodesDraggable={true}
            nodesConnectable={true}
            elementsSelectable={true}
          >
            <Background />
            <Controls />
          </ReactFlow>
        </ReactFlowProvider>
      </div>

      {/* Deployment Results */}
      {deployResults.length > 0 && (
        <div className="border-t border-gray-300 p-3 max-h-32 overflow-y-auto">
          <div className="text-xs font-semibold text-gray-700 mb-2">Deployment Results:</div>
          {deployResults.map((result, index) => (
            <div key={index} className={`mb-2 p-2 rounded border text-xs ${
              result.success ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'
            }`}>
              <div className="flex items-center gap-2 font-semibold">
                {result.success ? (
                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                ) : (
                  <XCircle className="w-4 h-4 text-red-600" />
                )}
                <p className={result.success ? 'text-green-800' : 'text-red-800'}>
                  {result.success 
                    ? `✅ Rule ${index + 1}: Deployed Successfully` 
                    : `❌ Rule ${index + 1}: Failed`}
                </p>
              </div>
              {result.message && (
                <p className="mt-1 text-gray-700">{result.message}</p>
              )}
              {result.workflow && (
                <p className="mt-1 text-green-700 font-mono text-[10px]">
                  Workflow ID: {result.workflow.workflow_id || 'N/A'}
                </p>
              )}
              {result.errors && result.errors.length > 0 && (
                <ul className="mt-1 list-disc list-inside pl-2">
                  {result.errors.map((err, i) => (
                    <li key={i} className="text-red-700 text-xs">{err}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Description Input */}
      <div className="border-t border-gray-300 p-3">
        <input
          type="text"
          placeholder="Workspace description..."
          value={description}
          onChange={(e) => onDescriptionChange(id, e.target.value)}
          className="w-full text-sm border border-gray-200 rounded px-2 py-1 focus:outline-none focus:border-blue-400"
        />
      </div>

      {/* Resize Handle */}
      <div
        className="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize bg-gray-300 hover:bg-gray-400 transition-colors"
        onMouseDown={handleResizeMouseDown}
      >
        <Maximize2 className="w-3 h-3 text-gray-600 m-0.5" />
      </div>
    </div>
  );
};

export default Workspace;
