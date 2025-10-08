'use client';

import React, { useState } from 'react';
import { X, Loader2, CheckCircle, ArrowLeft } from 'lucide-react';
import { createDTO, createStream } from '../lib/api';

interface CreateStreamModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

type Step = 1 | 2;

export const CreateStreamModal: React.FC<CreateStreamModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [step, setStep] = useState<Step>(1);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);

  // DTO Form State
  const [dtoId, setDtoId] = useState('');
  const [dtoDescription, setDtoDescription] = useState('');
  const [dtoSchema, setDtoSchema] = useState(JSON.stringify({
    type: "object",
    properties: {
      id: {
        type: "string",
        description: "Unique identifier",
        minLength: 1
      },
      name: {
        type: "string",
        description: "Name field",
        minLength: 1
      }
    },
    required: ["id", "name"],
    additionalProperties: false
  }, null, 2));

  // Stream Form State
  const [streamId, setStreamId] = useState('');
  const [streamName, setStreamName] = useState('');
  const [streamDescription, setStreamDescription] = useState('');
  const [batchSize, setBatchSize] = useState(10);
  const [autoCreate, setAutoCreate] = useState(true);
  const [createdDtoId, setCreatedDtoId] = useState('');

  const resetForm = () => {
    setStep(1);
    setIsLoading(false);
    setError(null);
    setShowSuccess(false);
    setDtoId('');
    setDtoDescription('');
    setDtoSchema(JSON.stringify({
      type: "object",
      properties: {
        id: {
          type: "string",
          description: "Unique identifier",
          minLength: 1
        },
        name: {
          type: "string",
          description: "Name field",
          minLength: 1
        }
      },
      required: ["id", "name"],
      additionalProperties: false
    }, null, 2));
    setStreamId('');
    setStreamName('');
    setStreamDescription('');
    setBatchSize(10);
    setAutoCreate(true);
    setCreatedDtoId('');
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleCreateDTO = async () => {
    setError(null);
    
    // Validate inputs
    if (!dtoId.trim()) {
      setError('DTO ID is required');
      return;
    }
    if (!dtoDescription.trim()) {
      setError('DTO description is required');
      return;
    }

    // Validate JSON schema
    let parsedSchema;
    try {
      parsedSchema = JSON.parse(dtoSchema);
    } catch (e) {
      setError('Invalid JSON schema format');
      return;
    }

    setIsLoading(true);
    try {
      const response = await createDTO({
        dto_id: dtoId,
        description: dtoDescription,
        schema: parsedSchema,
      });

      setCreatedDtoId(response.data.dto_id);
      setStep(2);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create DTO');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateStream = async () => {
    setError(null);
    
    // Validate inputs
    if (!streamId.trim()) {
      setError('Stream ID is required');
      return;
    }
    if (!streamName.trim()) {
      setError('Stream name is required');
      return;
    }
    if (!streamDescription.trim()) {
      setError('Stream description is required');
      return;
    }

    setIsLoading(true);
    try {
      await createStream({
        stream_id: streamId,
        stream_name: streamName,
        dto: createdDtoId,
        description: streamDescription,
        batch_size: batchSize,
        auto_create: autoCreate,
      });

      setShowSuccess(true);
      setTimeout(() => {
        onSuccess();
        handleClose();
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create stream');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <div>
            <h2 className="text-xl font-semibold text-gray-800">
              Create New Stream
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              Step {step} of 2: {step === 1 ? 'Create DTO' : 'Create Stream'}
            </p>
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
              <span className="font-medium">Stream created successfully!</span>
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
        <div className="p-6">
          {step === 1 ? (
            // Step 1: Create DTO
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  DTO ID *
                </label>
                <input
                  type="text"
                  value={dtoId}
                  onChange={(e) => setDtoId(e.target.value)}
                  placeholder="e.g., AttendanceEventDTO"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
                  disabled={isLoading}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description *
                </label>
                <input
                  type="text"
                  value={dtoDescription}
                  onChange={(e) => setDtoDescription(e.target.value)}
                  placeholder="e.g., Schema for attendance events"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
                  disabled={isLoading}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  JSON Schema *
                </label>
                <textarea
                  value={dtoSchema}
                  onChange={(e) => setDtoSchema(e.target.value)}
                  rows={12}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm text-gray-900"
                  disabled={isLoading}
                />
                <p className="text-xs text-gray-500 mt-1">
                  Define the JSON schema for your DTO
                </p>
              </div>
            </div>
          ) : (
            // Step 2: Create Stream
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  DTO
                </label>
                <input
                  type="text"
                  value={createdDtoId}
                  disabled
                  className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 text-gray-700"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Stream ID *
                </label>
                <input
                  type="text"
                  value={streamId}
                  onChange={(e) => setStreamId(e.target.value)}
                  placeholder="e.g., attendance:events"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
                  disabled={isLoading}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Stream Name *
                </label>
                <input
                  type="text"
                  value={streamName}
                  onChange={(e) => setStreamName(e.target.value)}
                  placeholder="e.g., attendance_events"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
                  disabled={isLoading}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description *
                </label>
                <input
                  type="text"
                  value={streamDescription}
                  onChange={(e) => setStreamDescription(e.target.value)}
                  placeholder="e.g., Stream for employee attendance events"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
                  disabled={isLoading}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Batch Size
                </label>
                <input
                  type="number"
                  value={batchSize}
                  onChange={(e) => setBatchSize(parseInt(e.target.value) || 10)}
                  min="1"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
                  disabled={isLoading}
                />
              </div>

              <div className="flex items-center">
                <input
                  type="checkbox"
                  id="autoCreate"
                  checked={autoCreate}
                  onChange={(e) => setAutoCreate(e.target.checked)}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                  disabled={isLoading}
                />
                <label htmlFor="autoCreate" className="ml-2 text-sm text-gray-700">
                  Auto-create stream in Redis
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-4 border-t border-gray-200 bg-gray-50">
          <div>
            {step === 2 && (
              <button
                onClick={() => setStep(1)}
                disabled={isLoading}
                className="flex items-center gap-2 px-4 py-2 text-gray-700 hover:text-gray-900 transition-colors disabled:opacity-50"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleClose}
              disabled={isLoading}
              className="px-4 py-2 text-gray-700 hover:text-gray-900 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            {step === 1 ? (
              <button
                onClick={handleCreateDTO}
                disabled={isLoading}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                Next: Create Stream
              </button>
            ) : (
              <button
                onClick={handleCreateStream}
                disabled={isLoading}
                className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                Create Stream
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateStreamModal;
