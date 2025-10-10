'use client';

import React, { useState, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import Workspace from './Workspace';
import { Plus } from 'lucide-react';
import { useActors } from '../hooks/useActors';

interface WorkspaceData {
  id: string;
  title: string;
  position: { x: number; y: number };
  size: { width: number; height: number };
  description: string;
}

interface CanvasProps {
  className?: string;
}

export const Canvas: React.FC<CanvasProps> = ({ className = '' }) => {
  const [workspaces, setWorkspaces] = useState<WorkspaceData[]>([
    {
      id: uuidv4(),
      title: 'Workspace 1',
      position: { x: 300, y: 100 },
      size: { width: 600, height: 400 },
      description: '',
    },
  ]);
  const [nextWorkspaceNumber, setNextWorkspaceNumber] = useState(2);
  
  // Fetch actors to pass down to workspaces
  const { actors } = useActors();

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
        backgroundSize: '20px 20px' 
      }}
    >
      {/* Add Workspace Button */}
      <button
        onClick={handleAddWorkspace}
        className="fixed top-4 right-4 z-50 bg-blue-600 hover:bg-blue-700 text-white rounded-lg px-4 py-2 shadow-lg transition-colors flex items-center gap-2"
      >
        <Plus className="w-4 h-4" />
        Add Workspace
      </button>

      {/* Instructions */}
      <div className="fixed top-4 left-1/2 transform -translate-x-1/2 z-40 bg-white border border-gray-300 rounded-lg px-4 py-2 shadow-lg">
        <p className="text-sm text-gray-600">
          Drag items from the palette into workspaces. Connect nodes by dragging from connection points (circles). Drag workspaces to move them around.
        </p>
      </div>

      {/* Workspaces */}
      {workspaces.map((workspace) => (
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
        />
      ))}

      {/* Background helper text when no workspaces */}
      {workspaces.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center text-gray-500">
            <h2 className="text-2xl font-semibold mb-2">No Workspaces</h2>
            <p className="text-lg mb-4">Click "Add Workspace" to get started</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default Canvas;
