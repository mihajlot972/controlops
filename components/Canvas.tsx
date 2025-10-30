'use client';

import React, { useState, useCallback, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import Workspace from './Workspace';
import { Plus, Loader2, AlertTriangle } from 'lucide-react';
import { useActors } from '../hooks/useActors';
import { fetchWorkflows, type WorkflowItem } from '../lib/api';

interface WorkspaceData {
  id: string;
  title: string;
  position: { x: number; y: number };
  size: { width: number; height: number };
  description: string;
  initialNodes?: any[];
  initialEdges?: any[];
  workflowId?: string;
}

interface CanvasProps {
  className?: string;
}

export const Canvas: React.FC<CanvasProps> = ({ className = '' }) => {
  const [workspaces, setWorkspaces] = useState<WorkspaceData[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(null);
  const [nextWorkspaceNumber, setNextWorkspaceNumber] = useState(1);
  const [isLoadingWorkflows, setIsLoadingWorkflows] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  
  // Fetch actors to pass down to workspaces
  const { actors } = useActors();

  // Load workflows on mount
  useEffect(() => {
    loadWorkflowsAsWorkspaces();
  }, []);

  const loadWorkflowsAsWorkspaces = async () => {
    try {
      setIsLoadingWorkflows(true);
      setLoadError(null);
      
      const response = await fetchWorkflows();
      
      if (response.success && response.data.length > 0) {
        // Convert workflows with workspace_structure into workspaces
        const loadedWorkspaces: WorkspaceData[] = response.data
          .filter(workflow => workflow.metadata?.workspace_structure)
          .map(workflow => {
            const structure = workflow.metadata!.workspace_structure!;
            return {
              id: structure.id || uuidv4(),
              title: structure.title || workflow.name,
              position: structure.layout?.position || { x: 300, y: 100 },
              size: structure.layout?.size || { width: 800, height: 570 },
              description: structure.description || workflow.description,
              initialNodes: structure.nodes || [],
              initialEdges: structure.edges || [],
              workflowId: workflow.workflow_id,
            };
          });

        if (loadedWorkspaces.length > 0) {
          setWorkspaces(loadedWorkspaces);
          setActiveWorkspaceId(loadedWorkspaces[0].id);
          setNextWorkspaceNumber(loadedWorkspaces.length + 1);
        } else {
          // No workflows with workspace structure, create default workspace
          const defaultWs = createDefaultWorkspace();
          setWorkspaces([defaultWs]);
          setActiveWorkspaceId(defaultWs.id);
          setNextWorkspaceNumber(2);
        }
      } else {
        // No workflows found, create default workspace
        const defaultWs = createDefaultWorkspace();
        setWorkspaces([defaultWs]);
        setActiveWorkspaceId(defaultWs.id);
        setNextWorkspaceNumber(2);
      }
    } catch (error) {
      console.error('Error loading workflows:', error);
      setLoadError(error instanceof Error ? error.message : 'Failed to load workflows');
      // Create default workspace on error
      const defaultWs = createDefaultWorkspace();
      setWorkspaces([defaultWs]);
      setActiveWorkspaceId(defaultWs.id);
      setNextWorkspaceNumber(2);
    } finally {
      setIsLoadingWorkflows(false);
    }
  };

  const createDefaultWorkspace = (): WorkspaceData => ({
    id: uuidv4(),
    title: 'Workspace 1',
    position: { x: 300, y: 100 },
    size: { width: 600, height: 400 },
    description: '',
  });

  const handleAddWorkspace = useCallback(() => {
    const newWorkspace: WorkspaceData = {
      id: uuidv4(),
      title: `Workspace ${nextWorkspaceNumber}`,
      position: { 
        x: 300 + (nextWorkspaceNumber - 1) * 50, 
        y: 100 + (nextWorkspaceNumber - 1) * 50 
      },
      size: { width: 600, height: 400 },
      description: '',
    };

    setWorkspaces((prev) => [...prev, newWorkspace]);
    setActiveWorkspaceId(newWorkspace.id);
    setNextWorkspaceNumber((prev) => prev + 1);
  }, [nextWorkspaceNumber]);

  const handleWorkspacePositionChange = useCallback(
    (id: string, position: { x: number; y: number }) => {
      setWorkspaces((prev) =>
        prev.map((workspace) =>
          workspace.id === id ? { ...workspace, position } : workspace
        )
      );
    },
    []
  );

  const handleWorkspaceSizeChange = useCallback(
    (id: string, size: { width: number; height: number }) => {
      setWorkspaces((prev) =>
        prev.map((workspace) =>
          workspace.id === id ? { ...workspace, size } : workspace
        )
      );
    },
    []
  );

  const handleWorkspaceClose = useCallback((id: string) => {
    setWorkspaces((prev) => prev.filter((workspace) => workspace.id !== id));
  }, []);

  const handleWorkspaceDescriptionChange = useCallback(
    (id: string, description: string) => {
      setWorkspaces((prev) =>
        prev.map((workspace) =>
          workspace.id === id ? { ...workspace, description } : workspace
        )
      );
    },
    []
  );

  return (
    <div 
      className={`relative w-full h-full min-h-screen bg-gray-50 overflow-auto ${className}`}
      style={{ 
        backgroundImage: 'radial-gradient(circle, #e5e7eb 1px, transparent 1px)',
        backgroundSize: '20px 20px',
        paddingBottom: '80px' // Add padding for bottom tab bar with margin
      }}
    >

      {/* Instructions */}
      <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-40 bg-white border border-gray-300 rounded-lg px-4 py-2 shadow-lg">
        <p className="text-sm text-gray-600">
          Drag items from the palette into workspaces. Connect nodes by dragging from connection points (circles). Drag workspaces to move them around.
        </p>
      </div>

      {/* Loading State */}
      {isLoadingWorkflows && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-50 bg-opacity-90 z-30">
          <div className="text-center">
            <Loader2 className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
            <p className="text-lg text-gray-700">Loading workflows...</p>
          </div>
        </div>
      )}

      {/* Error State */}
      {loadError && (
        <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-40 bg-red-50 border border-red-300 rounded-lg px-4 py-3 shadow-lg flex items-center gap-3 max-w-md">
          <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0" />
          <div>
            <p className="text-sm font-semibold text-red-800">Failed to load workflows</p>
            <p className="text-xs text-red-600">{loadError}</p>
          </div>
          <button
            onClick={() => setLoadError(null)}
            className="text-red-600 hover:text-red-800"
          >
            ×
          </button>
        </div>
      )}

      {/* Active Workspace */}
      {!isLoadingWorkflows && activeWorkspaceId && workspaces
        .filter(workspace => workspace.id === activeWorkspaceId)
        .map((workspace) => (
          <Workspace
            key={workspace.id}
            id={workspace.id}
            title={workspace.title}
            position={workspace.position}
            size={workspace.size}
            onPositionChange={handleWorkspacePositionChange}
            onSizeChange={handleWorkspaceSizeChange}
            onClose={handleWorkspaceClose}
            description={workspace.description}
            onDescriptionChange={handleWorkspaceDescriptionChange}
            actors={actors}
            initialNodes={workspace.initialNodes}
            initialEdges={workspace.initialEdges}
            workflowId={workspace.workflowId}
          />
        ))}

      {/* Background helper text when no workspaces */}
      {!isLoadingWorkflows && workspaces.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center text-gray-500">
            <h2 className="text-2xl font-semibold mb-2">No Workspaces</h2>
            <p className="text-lg mb-4">Click "Add Workspace" to get started</p>
          </div>
        </div>
      )}

      {/* Bottom Workspace Tabs */}
      {!isLoadingWorkflows && (
        <div className="fixed bottom-4 left-4 right-4 bg-white border border-gray-300 rounded-lg shadow-xl z-50">
          <div className="flex items-center justify-between px-4 py-3 gap-4">
            {/* Workspace Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto flex-1">
              {workspaces.map((workspace) => (
                <button
                  key={workspace.id}
                  onClick={() => setActiveWorkspaceId(workspace.id)}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border-2 transition-all whitespace-nowrap ${
                    activeWorkspaceId === workspace.id
                      ? 'bg-blue-50 border-blue-500 text-blue-700 font-semibold shadow-sm'
                      : 'bg-white border-gray-300 text-gray-600 hover:bg-gray-50 hover:border-gray-400'
                  }`}
                >
                  <span className="text-sm">{workspace.title}</span>
                  {activeWorkspaceId === workspace.id && (
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  )}
                </button>
              ))}
            </div>
            
            {/* Add Workspace Button */}
            <button
              onClick={handleAddWorkspace}
              className="bg-green-600 hover:bg-green-700 text-white rounded-lg px-4 py-2.5 shadow-md transition-colors flex items-center gap-2 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span className="text-sm font-medium">Add Workspace</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Canvas;
