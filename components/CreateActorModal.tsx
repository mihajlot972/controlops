'use client';

import React, { useState } from 'react';
import { X, Loader2, CheckCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { createActor } from '../lib/api';

interface CreateActorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const CreateActorModal: React.FC<CreateActorModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);

  // Basic Info
  const [actorId, setActorId] = useState('');
  const [actorType, setActorType] = useState<'http' | 'oracle'>('http');
  const [description, setDescription] = useState('');

  // HTTP Config
  const [method, setMethod] = useState('POST');
  const [url, setUrl] = useState('');
  const [headers, setHeaders] = useState(JSON.stringify({ "Content-Type": "application/json" }, null, 2));
  const [body, setBody] = useState(JSON.stringify({}, null, 2));
  const [timeout, setTimeout] = useState(10000);

  // Oracle Config
  const [oracleHost, setOracleHost] = useState('');
  const [oraclePort, setOraclePort] = useState(1521);
  const [oracleUsername, setOracleUsername] = useState('');
  const [oraclePassword, setOraclePassword] = useState('');
  const [oracleServiceName, setOracleServiceName] = useState('');
  const [oracleQuery, setOracleQuery] = useState('');
  const [oracleQueryType, setOracleQueryType] = useState<'select' | 'insert' | 'update' | 'delete'>('select');
  const [oracleParams, setOracleParams] = useState(JSON.stringify({}, null, 2));

  // Advanced Options (collapsible)
  const [showHooks, setShowHooks] = useState(false);
  const [showRetry, setShowRetry] = useState(false);
  const [showInputSchema, setShowInputSchema] = useState(false);
  const [showOutputSchema, setShowOutputSchema] = useState(false);

  // Hooks
  const [hooksEnabled, setHooksEnabled] = useState(false);
  const [hookFetcher, setHookFetcher] = useState('');
  const [hookCacheEnabled, setHookCacheEnabled] = useState(true);
  const [hookCacheKey, setHookCacheKey] = useState('');
  const [hookCacheTtl, setHookCacheTtl] = useState(3600);
  const [hookInject, setHookInject] = useState(JSON.stringify({}, null, 2));

  // Retry
  const [retryEnabled, setRetryEnabled] = useState(true);
  const [retryMaxAttempts, setRetryMaxAttempts] = useState(3);
  const [retryDelayMs, setRetryDelayMs] = useState(1000);
  const [retryFactor, setRetryFactor] = useState(2);
  const [retryStatusCodes, setRetryStatusCodes] = useState('[408, 429, 500, 502, 503, 504]');

  // Schemas
  const [inputSchema, setInputSchema] = useState(JSON.stringify({
    type: "object",
    properties: {},
    required: [],
    additionalProperties: false
  }, null, 2));
  const [outputSchema, setOutputSchema] = useState(JSON.stringify({
    type: "object",
    properties: {}
  }, null, 2));

  const resetForm = () => {
    setIsLoading(false);
    setError(null);
    setShowSuccess(false);
    setActorId('');
    setActorType('http');
    setDescription('');
    setMethod('POST');
    setUrl('');
    setHeaders(JSON.stringify({ "Content-Type": "application/json" }, null, 2));
    setBody(JSON.stringify({}, null, 2));
    setTimeout(10000);
    setOracleHost('');
    setOraclePort(1521);
    setOracleUsername('');
    setOraclePassword('');
    setOracleServiceName('');
    setOracleQuery('');
    setOracleQueryType('select');
    setOracleParams(JSON.stringify({}, null, 2));
    setShowHooks(false);
    setShowRetry(false);
    setShowInputSchema(false);
    setShowOutputSchema(false);
    setHooksEnabled(false);
    setHookFetcher('');
    setHookCacheEnabled(true);
    setHookCacheKey('');
    setHookCacheTtl(3600);
    setHookInject(JSON.stringify({}, null, 2));
    setRetryEnabled(true);
    setRetryMaxAttempts(3);
    setRetryDelayMs(1000);
    setRetryFactor(2);
    setRetryStatusCodes('[408, 429, 500, 502, 503, 504]');
    setInputSchema(JSON.stringify({ type: "object", properties: {}, required: [], additionalProperties: false }, null, 2));
    setOutputSchema(JSON.stringify({ type: "object", properties: {} }, null, 2));
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleCreateActor = async () => {
    setError(null);

    // Validate basic fields
    if (!actorId.trim()) {
      setError('Actor ID is required');
      return;
    }
    if (!description.trim()) {
      setError('Description is required');
      return;
    }

    // Build request based on actor type
    const request: any = {
      actor_id: actorId,
      type: actorType,
      description: description,
      config: {}
    };

    try {
      if (actorType === 'http') {
        // Validate HTTP fields
        if (!url.trim()) {
          setError('URL is required for HTTP actors');
          return;
        }

        request.config.method = method;
        request.config.url = url;
        request.config.timeout = timeout;

        // Parse headers
        if (headers.trim()) {
          request.config.headers = JSON.parse(headers);
        }

        // Parse body (only for POST, PUT, PATCH)
        if (['POST', 'PUT', 'PATCH'].includes(method) && body.trim()) {
          request.config.body = JSON.parse(body);
        }
      } else {
        // Oracle config
        if (!oracleHost.trim() || !oracleUsername.trim() || !oraclePassword.trim() || !oracleQuery.trim()) {
          setError('Host, username, password, and query are required for Oracle actors');
          return;
        }

        request.config.connection = {
          host: oracleHost,
          port: oraclePort,
          username: oracleUsername,
          password: oraclePassword,
          serviceName: oracleServiceName || undefined,
          poolSize: 5
        };
        request.config.query = oracleQuery;
        request.config.queryType = oracleQueryType;
        request.config.timeout = timeout;

        if (oracleParams.trim()) {
          request.config.params = JSON.parse(oracleParams);
        }
      }

      // Add retry config
      if (retryEnabled) {
        const statusCodes = JSON.parse(retryStatusCodes);
        request.config.retry = {
          enabled: true,
          maxAttempts: retryMaxAttempts,
          delayMs: retryDelayMs,
          factor: retryFactor,
          statusCodes: statusCodes
        };
      }

      // Add hooks
      if (hooksEnabled && hookFetcher.trim()) {
        const injectObj = JSON.parse(hookInject);
        request.hooks = {
          beforeRequest: {
            type: 'fetcher',
            fetcher: hookFetcher,
            inject: injectObj
          }
        };

        if (hookCacheEnabled && hookCacheKey.trim()) {
          request.hooks.beforeRequest.cache = {
            enabled: true,
            key: hookCacheKey,
            ttl: hookCacheTtl
          };
        }
      }

      // Add schemas
      if (inputSchema.trim()) {
        request.input_schema = JSON.parse(inputSchema);
      }
      if (outputSchema.trim()) {
        request.output_schema = JSON.parse(outputSchema);
      }

      setIsLoading(true);
      await createActor(request);

      setShowSuccess(true);
      window.setTimeout(() => {
        onSuccess();
        handleClose();
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create actor');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200 sticky top-0 bg-white z-10">
          <div>
            <h2 className="text-xl font-semibold text-gray-800">Create New Actor</h2>
            <p className="text-sm text-gray-500 mt-1">Configure your HTTP or Oracle actor</p>
          </div>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
            disabled={isLoading}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Success Message */}
        {showSuccess && (
          <div className="p-4 bg-green-50 border-b border-green-200">
            <div className="flex items-center gap-2 text-green-700">
              <CheckCircle className="w-5 h-5" />
              <span className="font-medium">Actor created successfully!</span>
            </div>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="p-4 bg-red-50 border-b border-red-200">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {/* Form Content */}
        <div className="p-6 space-y-6">
          {/* Basic Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-800">Basic Information</h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Actor ID *
                </label>
                <input
                  type="text"
                  value={actorId}
                  onChange={(e) => setActorId(e.target.value)}
                  placeholder="e.g., sms.sendMessage"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
                  disabled={isLoading}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Type *
                </label>
                <select
                  value={actorType}
                  onChange={(e) => setActorType(e.target.value as 'http' | 'oracle')}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
                  disabled={isLoading}
                >
                  <option value="http">HTTP</option>
                  <option value="oracle">Oracle</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description *
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g., Send SMS via notification engine"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
                disabled={isLoading}
              />
            </div>
          </div>

          {/* Configuration Section */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-800">Configuration</h3>

            {actorType === 'http' ? (
              // HTTP Configuration
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Method *
                    </label>
                    <select
                      value={method}
                      onChange={(e) => setMethod(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
                      disabled={isLoading}
                    >
                      <option value="GET">GET</option>
                      <option value="POST">POST</option>
                      <option value="PUT">PUT</option>
                      <option value="PATCH">PATCH</option>
                      <option value="DELETE">DELETE</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Timeout (ms)
                    </label>
                    <input
                      type="number"
                      value={timeout}
                      onChange={(e) => setTimeout(parseInt(e.target.value) || 10000)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
                      disabled={isLoading}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    URL *
                  </label>
                  <input
                    type="text"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://api.example.com/endpoint"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
                    disabled={isLoading}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Headers (JSON)
                  </label>
                  <textarea
                    value={headers}
                    onChange={(e) => setHeaders(e.target.value)}
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm text-gray-900"
                    disabled={isLoading}
                  />
                </div>

                {['POST', 'PUT', 'PATCH'].includes(method) && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Body (JSON)
                    </label>
                    <textarea
                      value={body}
                      onChange={(e) => setBody(e.target.value)}
                      rows={6}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm text-gray-900"
                      disabled={isLoading}
                    />
                  </div>
                )}
              </div>
            ) : (
              // Oracle Configuration
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Host *
                    </label>
                    <input
                      type="text"
                      value={oracleHost}
                      onChange={(e) => setOracleHost(e.target.value)}
                      placeholder="localhost"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
                      disabled={isLoading}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Port
                    </label>
                    <input
                      type="number"
                      value={oraclePort}
                      onChange={(e) => setOraclePort(parseInt(e.target.value) || 1521)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
                      disabled={isLoading}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Username *
                    </label>
                    <input
                      type="text"
                      value={oracleUsername}
                      onChange={(e) => setOracleUsername(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
                      disabled={isLoading}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Password *
                    </label>
                    <input
                      type="password"
                      value={oraclePassword}
                      onChange={(e) => setOraclePassword(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
                      disabled={isLoading}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Service Name
                    </label>
                    <input
                      type="text"
                      value={oracleServiceName}
                      onChange={(e) => setOracleServiceName(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
                      disabled={isLoading}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Query Type *
                    </label>
                    <select
                      value={oracleQueryType}
                      onChange={(e) => setOracleQueryType(e.target.value as any)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
                      disabled={isLoading}
                    >
                      <option value="select">SELECT</option>
                      <option value="insert">INSERT</option>
                      <option value="update">UPDATE</option>
                      <option value="delete">DELETE</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    SQL Query *
                  </label>
                  <textarea
                    value={oracleQuery}
                    onChange={(e) => setOracleQuery(e.target.value)}
                    rows={4}
                    placeholder="SELECT * FROM table WHERE id = :1"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm text-gray-900"
                    disabled={isLoading}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Params (JSON)
                  </label>
                  <textarea
                    value={oracleParams}
                    onChange={(e) => setOracleParams(e.target.value)}
                    rows={3}
                    placeholder='{"1": "${params.id}"}'
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm text-gray-900"
                    disabled={isLoading}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Advanced Options - Collapsible Sections */}
          <div className="space-y-3">
            <h3 className="text-lg font-semibold text-gray-800">Advanced Options</h3>

            {/* Retry Settings */}
            <div className="border border-gray-200 rounded-md">
              <button
                onClick={() => setShowRetry(!showRetry)}
                className="w-full flex items-center justify-between p-3 hover:bg-gray-50 transition-colors"
                type="button"
              >
                <span className="font-medium text-gray-700">Retry Settings</span>
                {showRetry ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
              </button>
              {showRetry && (
                <div className="p-4 border-t border-gray-200 space-y-3">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="retryEnabled"
                      checked={retryEnabled}
                      onChange={(e) => setRetryEnabled(e.target.checked)}
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <label htmlFor="retryEnabled" className="ml-2 text-sm text-gray-700">
                      Enable retry
                    </label>
                  </div>
                  {retryEnabled && (
                    <>
                      <div className="grid grid-cols-3 gap-3">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Max Attempts
                          </label>
                            <input
                              type="number"
                              value={retryMaxAttempts}
                              onChange={(e) => setRetryMaxAttempts(parseInt(e.target.value) || 3)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
                            />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Delay (ms)
                          </label>
                            <input
                              type="number"
                              value={retryDelayMs}
                              onChange={(e) => setRetryDelayMs(parseInt(e.target.value) || 1000)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
                            />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">
                            Factor
                          </label>
                            <input
                              type="number"
                              value={retryFactor}
                              onChange={(e) => setRetryFactor(parseInt(e.target.value) || 2)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
                            />
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Status Codes (JSON array)
                        </label>
                        <input
                          type="text"
                          value={retryStatusCodes}
                          onChange={(e) => setRetryStatusCodes(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm text-gray-900"
                        />
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Hooks */}
            <div className="border border-gray-200 rounded-md">
              <button
                onClick={() => setShowHooks(!showHooks)}
                className="w-full flex items-center justify-between p-3 hover:bg-gray-50 transition-colors"
                type="button"
              >
                <span className="font-medium text-gray-700">Hooks (beforeRequest)</span>
                {showHooks ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
              </button>
              {showHooks && (
                <div className="p-4 border-t border-gray-200 space-y-3">
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="hooksEnabled"
                      checked={hooksEnabled}
                      onChange={(e) => setHooksEnabled(e.target.checked)}
                      className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <label htmlFor="hooksEnabled" className="ml-2 text-sm text-gray-700">
                      Enable hooks
                    </label>
                  </div>
                  {hooksEnabled && (
                    <>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Fetcher ID
                        </label>
                        <input
                          type="text"
                          value={hookFetcher}
                          onChange={(e) => setHookFetcher(e.target.value)}
                          placeholder="e.g., auth.getToken"
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Inject (JSON)
                        </label>
                        <textarea
                          value={hookInject}
                          onChange={(e) => setHookInject(e.target.value)}
                          rows={3}
                          placeholder='{"headers.Authorization": "Bearer ${result.token}"}'
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm text-gray-900"
                        />
                      </div>
                      <div className="flex items-center">
                        <input
                          type="checkbox"
                          id="hookCacheEnabled"
                          checked={hookCacheEnabled}
                          onChange={(e) => setHookCacheEnabled(e.target.checked)}
                          className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                        />
                        <label htmlFor="hookCacheEnabled" className="ml-2 text-sm text-gray-700">
                          Enable cache
                        </label>
                      </div>
                      {hookCacheEnabled && (
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              Cache Key
                            </label>
                            <input
                              type="text"
                              value={hookCacheKey}
                              onChange={(e) => setHookCacheKey(e.target.value)}
                              placeholder="e.g., auth_token"
                              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                              TTL (seconds)
                            </label>
                            <input
                              type="number"
                              value={hookCacheTtl}
                              onChange={(e) => setHookCacheTtl(parseInt(e.target.value) || 3600)}
                              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
                            />
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Input Schema */}
            <div className="border border-gray-200 rounded-md">
              <button
                onClick={() => setShowInputSchema(!showInputSchema)}
                className="w-full flex items-center justify-between p-3 hover:bg-gray-50 transition-colors"
                type="button"
              >
                <span className="font-medium text-gray-700">Input Schema</span>
                {showInputSchema ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
              </button>
              {showInputSchema && (
                <div className="p-4 border-t border-gray-200">
                  <textarea
                    value={inputSchema}
                    onChange={(e) => setInputSchema(e.target.value)}
                    rows={8}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm text-gray-900"
                  />
                </div>
              )}
            </div>

            {/* Output Schema */}
            <div className="border border-gray-200 rounded-md">
              <button
                onClick={() => setShowOutputSchema(!showOutputSchema)}
                className="w-full flex items-center justify-between p-3 hover:bg-gray-50 transition-colors"
                type="button"
              >
                <span className="font-medium text-gray-700">Output Schema</span>
                {showOutputSchema ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
              </button>
              {showOutputSchema && (
                <div className="p-4 border-t border-gray-200">
                  <textarea
                    value={outputSchema}
                    onChange={(e) => setOutputSchema(e.target.value)}
                    rows={6}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm text-gray-900"
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 p-4 border-t border-gray-200 bg-gray-50 sticky bottom-0">
          <button
            onClick={handleClose}
            disabled={isLoading}
            className="px-4 py-2 text-gray-700 hover:text-gray-900 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleCreateActor}
            disabled={isLoading}
            className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
            Create Actor
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreateActorModal;
