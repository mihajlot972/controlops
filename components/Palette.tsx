'use client';

import React from 'react';
import { Clock, MessageSquare, FileText, Loader2, AlertTriangle, Globe, Database, Zap, Plus } from 'lucide-react';
import { useStreams } from '../hooks/useStreams';
import { useActors } from '../hooks/useActors';
import { CreateStreamModal } from './CreateStreamModal';
import { CreateActorModal } from './CreateActorModal';

export interface PaletteItem {
  id: string;
  type: 'stream' | 'rule' | 'actor';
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

// Static generic stream item
const genericStreamItem: PaletteItem = {
  id: 'generic-stream',
  type: 'stream',
  label: 'Data Stream',
  icon: <MessageSquare className="w-6 h-6" />,
  description: 'Dynamic stream - connect an actor to configure'
};

// Icon mapping for different stream types
const getStreamIcon = (streamName: string): React.ReactNode => {
  const lowerName = streamName.toLowerCase();
  if (lowerName.includes('attendance')) {
    return <Clock className="w-6 h-6" />;
  } else if (lowerName.includes('sms') || lowerName.includes('message')) {
    return <MessageSquare className="w-6 h-6" />;
  } else {
    return <MessageSquare className="w-6 h-6" />;
  }
};

// Icon mapping for different actor types
const getActorTypeIcon = (actorType: string): React.ReactNode => {
  switch (actorType.toLowerCase()) {
    case 'http':
      return <Globe className="w-6 h-6" />;
    case 'oracle':
      return <Database className="w-6 h-6" />;
    case 'db':
    case 'mongodb':
      return <Database className="w-6 h-6" />;
    default:
      return <Zap className="w-6 h-6" />;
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
  const [isStreamModalOpen, setIsStreamModalOpen] = React.useState(false);
  const [isActorModalOpen, setIsActorModalOpen] = React.useState(false);
  const paletteRef = React.useRef<HTMLDivElement>(null);
  
  // Fetch streams and actors from backend
  const { streams, isLoading: streamsLoading, error: streamsError, refetch: refetchStreams } = useStreams();
  const { actors, isLoading: actorsLoading, error: actorsError, refetch: refetchActors } = useActors();
  
  // Create dynamic palette items from streams
  const streamItems: PaletteItem[] = streams.map(stream => ({
    id: stream.stream_id,
    type: 'stream' as const,
    label: stream.stream_name.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
    icon: getStreamIcon(stream.stream_name),
    description: stream.description
  }));
  
  // Create dynamic palette items from actors
  const actorItems: PaletteItem[] = actors.map(actor => ({
    id: actor.actor_id,
    type: 'actor' as const,
    label: actor.actor_id.split('.').pop()?.toUpperCase() || actor.actor_id.toUpperCase(),
    icon: getActorTypeIcon(actor.type),
    description: actor.description
  }));
  
  // Combine all items: streams, generic stream, rule, and actors
  const paletteItems: PaletteItem[] = [...streamItems, genericStreamItem, ruleItem, ...actorItems];
  
  // Merge loading and error states
  const isLoading = streamsLoading || actorsLoading;
  const error = streamsError || actorsError;
  const refetch = () => {
    refetchStreams();
    refetchActors();
  };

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
    // Find the stream data if this is a stream item
    const streamData = item.type === 'stream' 
      ? streams.find(s => s.stream_id === item.id)
      : null;
    
    // Only serialize the data, not the React component (icon)
    const serializableItem = {
      id: item.id,
      type: item.type,
      label: item.label,
      description: item.description,
      // Include stream metadata if available
      streamDTO: streamData?.dto,
      streamBatchSize: streamData?.batch_size,
    };
    e.dataTransfer.setData('application/json', JSON.stringify(serializableItem));
    e.dataTransfer.effectAllowed = 'copy';
  };

  const handleStreamCreated = () => {
    refetchStreams();
  };

  const handleActorCreated = () => {
    refetchActors();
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
          <span className="ml-2 text-sm text-gray-500">Loading...</span>
        </div>
      )}
      
      {/* Error State */}
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 rounded mb-3">
          <div className="flex items-center gap-2 text-red-700">
            <AlertTriangle className="w-4 h-4" />
            <span className="text-sm">Failed to load data</span>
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
          {/* Streams Section */}
          {streamItems.length > 0 && (
            <>
              <div className="flex items-center justify-between mb-2">
                <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Data Streams
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsStreamModalOpen(true);
                  }}
                  className="p-1 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                  title="Add new stream"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              {streamItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 p-2 bg-gray-50 hover:bg-gray-100 rounded cursor-grab border border-gray-200 transition-colors"
                  draggable
                  onDragStart={(e) => handleItemDragStart(e, item)}
                  onMouseDown={(e) => e.stopPropagation()}
                  title={item.description}
                >
                  <div className="text-gray-600">
                    {item.icon}
                  </div>
                  <span className="text-sm text-gray-700 select-none truncate">
                    {item.label}
                  </span>
                </div>
              ))}
            </>
          )}
          
          {/* Generic Stream Item */}
          {streamItems.length > 0 && <div className="border-t border-gray-300 my-3"></div>}
          <div
            key={genericStreamItem.id}
            className="flex items-center gap-3 p-2 bg-yellow-50 hover:bg-yellow-100 rounded cursor-grab border border-yellow-300 transition-colors"
            draggable
            onDragStart={(e) => handleItemDragStart(e, genericStreamItem)}
            onMouseDown={(e) => e.stopPropagation()}
            title={genericStreamItem.description}
          >
            <div className="text-yellow-600">
              {genericStreamItem.icon}
            </div>
            <span className="text-sm text-gray-700 select-none truncate">
              {genericStreamItem.label}
            </span>
          </div>

          {/* Rule Item */}
          <div className="border-t border-gray-300 my-3"></div>
          <div
            key={ruleItem.id}
            className="flex items-center gap-3 p-2 bg-gray-50 hover:bg-gray-100 rounded cursor-grab border border-gray-200 transition-colors"
            draggable
            onDragStart={(e) => handleItemDragStart(e, ruleItem)}
            onMouseDown={(e) => e.stopPropagation()}
            title={ruleItem.description}
          >
            <div className="text-gray-600">
              {ruleItem.icon}
            </div>
            <span className="text-sm text-gray-700 select-none truncate">
              {ruleItem.label}
            </span>
          </div>
          
          {/* Actors Section */}
          {actorItems.length > 0 && (
            <>
              <div className="border-t border-gray-300 my-3"></div>
              <div className="flex items-center justify-between mb-2">
                <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
                  Data Objects
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsActorModalOpen(true);
                  }}
                  className="p-1 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                  title="Add new actor"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              {actorItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 p-2 bg-gray-50 hover:bg-gray-100 rounded cursor-grab border border-gray-200 transition-colors"
                  draggable
                  onDragStart={(e) => handleItemDragStart(e, item)}
                  onMouseDown={(e) => e.stopPropagation()}
                  title={item.description}
                >
                  <div className="text-gray-600">
                    {item.icon}
                  </div>
                  <span className="text-sm text-gray-700 select-none truncate">
                    {item.label}
                  </span>
                </div>
              ))}
            </>
          )}
        </div>
      )}

      {/* Create Stream Modal */}
      <CreateStreamModal
        isOpen={isStreamModalOpen}
        onClose={() => setIsStreamModalOpen(false)}
        onSuccess={handleStreamCreated}
      />

      {/* Create Actor Modal */}
      <CreateActorModal
        isOpen={isActorModalOpen}
        onClose={() => setIsActorModalOpen(false)}
        onSuccess={handleActorCreated}
      />
    </div>
  );
};

export default Palette;
