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
import { Database, MessageSquare, Phone, MessageCircle, User, X, Maximize2 } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { PaletteItem } from './Palette';

// Custom Rule Node Component
const RuleNode = ({ data, id }: { data: any; id: string }) => {
  const [text, setText] = useState(data.text || '');

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);
    data.onTextChange?.(id, e.target.value);
  };

  return (
    <div className="bg-white border-2 border-blue-400 rounded-lg p-3 min-w-64 min-h-32 shadow-lg relative">
      {/* Input Handle */}
      <Handle
        type="target"
        position={Position.Left}
        className="w-3 h-3 bg-blue-400 border-2 border-white"
      />
      
      <div className="text-xs font-semibold text-blue-600 mb-2">Rule</div>
      <textarea
        value={text}
        onChange={handleTextChange}
        placeholder="Enter rule logic..."
        className="w-full h-24 text-sm text-gray-900 placeholder-gray-500 border border-gray-200 rounded p-2 resize-none focus:outline-none focus:border-blue-400 bg-white"
      />
      
      {/* Output Handle */}
      <Handle
        type="source"
        position={Position.Right}
        className="w-3 h-3 bg-blue-400 border-2 border-white"
      />
    </div>
  );
};

// Standard Node Component
const StandardNode = ({ data }: { data: any }) => {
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
        return 'text-gray-600 border-gray-400';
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
        return 'bg-gray-400';
      default:
        return 'bg-gray-400';
    }
  };

  return (
    <div className={`bg-white border-2 rounded-lg p-3 shadow-lg relative ${getColor()}`}>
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
  );
};

const nodeTypes: NodeTypes = {
  standard: StandardNode,
  rule: RuleNode,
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
}) => {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const workspaceRef = useRef<HTMLDivElement>(null);

  const onConnect = useCallback(
    (params: Connection) => setEdges((eds) => addEdge(params, eds)),
    [setEdges]
  );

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

      const newNode: Node = {
        id: uuidv4(),
        type: itemData.type === 'rule' ? 'rule' : 'standard',
        position: { x, y },
        data: {
          label: itemData.label,
          type: itemData.type,
          text: itemData.type === 'rule' ? '' : undefined,
          onTextChange: itemData.type === 'rule' ? handleRuleTextChange : undefined,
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

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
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
          >
            <Background />
            <Controls />
          </ReactFlow>
        </ReactFlowProvider>
      </div>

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
