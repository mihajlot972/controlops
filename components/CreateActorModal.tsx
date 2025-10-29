'use client';

import React, { useState } from 'react';
import { X, Loader2, CheckCircle, Sparkles, AlertCircle } from 'lucide-react';
import { createActor, generateActorWithAI } from '../lib/api';
import { DATABASE_CONFIG, AI_ACTOR_GENERATOR_URL } from '../lib/config';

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

  // AI-based fields
  const [question, setQuestion] = useState('');

  const resetForm = () => {
    setIsLoading(false);
    setError(null);
    setShowSuccess(false);
    setQuestion('');
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleGenerateActor = async () => {
    setError(null);

    // Validate fields
    if (!question.trim()) {
      setError('Question is required');
      return;
    }

    try {
      setIsLoading(true);

      // Step 1: Generate actor using AI
      const aiRequest = {
        question: question.trim(),
        actorType: 'oracle',
        context: {
          database: DATABASE_CONFIG
        },
        desiredActorId: `actor_${Date.now()}`
      };

      const aiResponse = await generateActorWithAI(AI_ACTOR_GENERATOR_URL, aiRequest);

      if (!aiResponse.success) {
        throw new Error('AI generation failed');
      }

      // Step 2: Create the actor using the generated configuration
      const actorRequest = {
        actor_id: aiResponse.actor.actor_id,
        type: aiResponse.actor.type as 'http' | 'oracle',
        description: aiResponse.actor.description,
        config: aiResponse.actor.config,
        input_schema: aiResponse.actor.input_schema as {
          type: string;
          properties?: Record<string, unknown>;
          required?: string[];
          additionalProperties?: boolean;
        },
        output_schema: aiResponse.actor.output_schema as {
          type: string;
          properties?: Record<string, unknown>;
          required?: string[];
        }
      };

      await createActor(actorRequest);

      setShowSuccess(true);
      window.setTimeout(() => {
        onSuccess();
        handleClose();
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate and create actor');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 sticky top-0 bg-white z-10">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-100 rounded-lg">
              <Sparkles className="w-6 h-6 text-purple-600" />
            </div>
          <div>
              <h2 className="text-xl font-semibold text-gray-800">Create Data Object</h2>
              <p className="text-sm text-gray-500 mt-1">Ask a question to create your data object</p>
            </div>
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
              <span className="font-medium">Actor generated and created successfully!</span>
            </div>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="p-4 bg-red-50 border-b border-red-200">
            <div className="flex items-center gap-2 text-red-700">
              <AlertCircle className="w-5 h-5" />
              <p className="text-sm">{error}</p>
            </div>
          </div>
        )}

        {/* Form Content */}
        <div className="p-6 space-y-6">
          {/* Database Info Banner */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
              <div className="flex-1">
                <h4 className="text-sm font-semibold text-blue-900 mb-1">Database Configuration</h4>
                <p className="text-xs text-blue-700">
                  Using configured database: <span className="font-mono">{DATABASE_CONFIG.type}</span> at{' '}
                  <span className="font-mono">{DATABASE_CONFIG.host}:{DATABASE_CONFIG.port}</span>
                </p>
              </div>
              </div>
            </div>

          {/* Question Input */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                What kind of data object do you need? *
              </label>
              <textarea
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="e.g., Get all tickets from the ask table"
                rows={4}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 text-gray-900 placeholder-gray-400"
                disabled={isLoading}
              />
              <p className="text-xs text-gray-500 mt-1">
                Describe what data you want to fetch or manipulate in natural language
              </p>
            </div>
          </div>

          {/* Form only asks for question, actor_id is auto-generated */}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200 bg-gray-50 sticky bottom-0">
          <button
            onClick={handleClose}
            disabled={isLoading}
            className="px-5 py-2.5 text-gray-700 hover:text-gray-900 transition-colors disabled:opacity-50 font-medium"
          >
            Cancel
          </button>
          <button
            onClick={handleGenerateActor}
            disabled={isLoading}
            className="px-5 py-2.5 bg-gradient-to-r from-purple-600 to-purple-700 text-white rounded-lg hover:from-purple-700 hover:to-purple-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 font-medium shadow-sm"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Generate Actor
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreateActorModal;
