'use client';

import React from 'react';
import { Clock, MessageSquare, FileText, Loader2, AlertTriangle } from 'lucide-react';
import { useStreams } from '../hooks/useStreams';

export interface PaletteItem {
  id: string;
  type: 'stream' | 'rule';
  label: string;
  icon: React.ReactNode;
  description?: string;
}

// Static rule item (always present)
const ruleItem: PaletteItem = {
  id: 'rule',
  type: 'rule',
  label: 'Rule',
  icon: <FileText className="w-6 h-6" />,
  description: 'Automation rule'
};

// Icon mapping for different stream types
const getStreamIcon = (streamName: string): React.ReactNode => {
  switch (streamName) {
    case 'attendance-events':
      return <Clock className="w-6 h-6" />;
    case 'sms-events':
      return <MessageSquare className="w-6 h-6" />;
    default:
      return <MessageSquare className="w-6 h-6" />;
  }
};

interface PaletteProps {
  position?: { x: number; y: number };
  onPositionChange?: (position: { x: number; y: number }) => void;
}

export const Palette: React.FC<PaletteProps> = ({ 
  position = { x: 20, y: 100 }, 
  onPositionChange 
}) => {
  const [isDragging, setIsDragging] = React.useState(false);
  const [dragOffset, setDragOffset] = React.useState({ x: 0, y: 0 });
  const paletteRef = React.useRef<HTMLDivElement>(null);
  
  // Fetch streams from backend
  const { streams, isLoading, error, refetch } = useStreams();
  
  // Create dynamic palette items from streams
  const streamItems: PaletteItem[] = streams.map(stream => ({
    id: stream.id,
    type: 'stream' as const,
    label: stream.name.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase()),
    icon: getStreamIcon(stream.name),
    description: stream.description
  }));
  
  // Combine streams with rule item
  const paletteItems: PaletteItem[] = [...streamItems, ruleItem];

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!paletteRef.current) return;
    
    const rect = paletteRef.current.getBoundingClientRect();
    setDragOffset({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
    setIsDragging(true);
  };

  React.useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      
      const newPosition = {
        x: e.clientX - dragOffset.x,
        y: e.clientY - dragOffset.y,
      };
      
      onPositionChange?.(newPosition);
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, dragOffset, onPositionChange]);

  const handleItemDragStart = (e: React.DragEvent, item: PaletteItem) => {
    // Only serialize the data, not the React component (icon)
    const serializableItem = {
      id: item.id,
      type: item.type,
      label: item.label,
      description: item.description,
    };
    e.dataTransfer.setData('application/json', JSON.stringify(serializableItem));
    e.dataTransfer.effectAllowed = 'copy';
  };

  return (
    <div
      ref={paletteRef}
      className={`fixed bg-white border border-gray-300 rounded-lg shadow-lg p-4 w-48 z-50 ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
      style={{
        left: position.x,
        top: position.y,
      }}
      onMouseDown={handleMouseDown}
    >
      <div className="mb-3 text-sm font-semibold text-gray-700 select-none">
        Palette
      </div>
      
      {/* Loading State */}
      {isLoading && (
        <div className="flex items-center justify-center p-4">
          <Loader2 className="w-4 h-4 animate-spin text-gray-500" />
          <span className="ml-2 text-sm text-gray-500">Loading streams...</span>
        </div>
      )}
      
      {/* Error State */}
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded mb-3">
          <div className="flex items-center gap-2 text-red-700">
            <AlertTriangle className="w-4 h-4" />
            <span className="text-sm">Failed to load streams</span>
          </div>
          <button 
            onClick={refetch}
            className="text-xs text-red-600 hover:text-red-800 mt-1 underline"
          >
            Retry
          </button>
        </div>
      )}
      
      {/* Palette Items */}
      {!isLoading && (
        <div className="space-y-2">
          {paletteItems.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-3 p-2 bg-gray-50 hover:bg-gray-100 rounded cursor-grab border border-gray-200 transition-colors"
              draggable
              onDragStart={(e) => handleItemDragStart(e, item)}
              onMouseDown={(e) => e.stopPropagation()} // Prevent palette drag when dragging items
              title={item.description} // Show description on hover
            >
              <div className="text-gray-600">
                {item.icon}
              </div>
              <span className="text-sm text-gray-700 select-none">
                {item.label}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Palette;
