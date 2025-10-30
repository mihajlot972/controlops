'use client';

import React from 'react';
import { Clock, MessageSquare, FileText, Loader2, AlertTriangle, Globe, Database, Zap, Plus, ChevronDown, ChevronRight, List, Camera, Eye, Wifi } from 'lucide-react';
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
  category: 'data-source' | 'queue' | 'business-rule' | 'actions' | 'miscellaneous' | 'workspace';
}

export interface PaletteCategory {
  id: string;
  label: string;
  items: PaletteItem[];
}

// Static rule item (always present)
const ruleItem: PaletteItem = {
  id: 'rule',
  type: 'rule',
  label: 'Rule',
  icon: <FileText className="w-6 h-6" />,
  description: 'Automation rule',
  category: 'business-rule'
};

// Static generic stream item
const genericStreamItem: PaletteItem = {
  id: 'generic-stream',
  type: 'stream',
  label: 'Queue',
  icon: <List className="w-6 h-6" />,
  description: 'Dynamic queue - connect an actor to configure',
  category: 'queue'
};

// Static generic SQL Server item
const genericSqlServerItem: PaletteItem = {
  id: 'generic-sqlserver',
  type: 'actor',
  label: 'SQL Server',
  icon: <Database className="w-6 h-6" />,
  description: 'SQL Server database - drag to workspace to configure',
  category: 'data-source'
};

// Static camera item
const cameraItem: PaletteItem = {
  id: 'camera',
  type: 'stream',
  label: 'Camera',
  icon: <Camera className="w-6 h-6" />,
  description: 'Camera stream - drag to workspace to configure',
  category: 'data-source'
};

// Static facereader item
const facereaderItem: PaletteItem = {
  id: 'facereader',
  type: 'actor',
  label: 'Face Reader',
  icon: <Eye className="w-6 h-6" />,
  description: 'Face recognition and reading - drag to workspace to configure',
  category: 'data-source'
};

// Static webhook item
const webhookItem: PaletteItem = {
  id: 'webhook',
  type: 'stream',
  label: 'Webhook',
  icon: <Wifi className="w-6 h-6" />,
  description: 'Webhook endpoint - drag to workspace to configure',
  category: 'data-source'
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
  const [expandedCategories, setExpandedCategories] = React.useState<Set<string>>(
    new Set(['data-source', 'queue', 'business-rule', 'actions', 'miscellaneous'])
  );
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
    description: stream.description,
    category: 'queue' as const
  }));
  
  // Create dynamic palette items from actors
  // Only show actors with "send" in their name (actions category)
  // Hide all other actors from data-source category (only show generic SQL Server)
  const actorItems: PaletteItem[] = actors
    .filter(actor => {
      const actorName = actor.actor_id.toLowerCase();
      // Only include actors with "send" in their name (for actions category)
      return actorName.includes('send');
    })
    .map(actor => ({
      id: actor.actor_id,
      type: 'actor' as const,
      label: actor.actor_id.split('.').pop()?.toUpperCase() || actor.actor_id.toUpperCase(),
      icon: getActorTypeIcon(actor.type),
      description: actor.description,
      category: 'actions' as const
    }));
  
  // Combine all items: streams, generic stream, rule, action actors, and generic SQL Server
  const allItems: PaletteItem[] = [...streamItems, genericStreamItem, ruleItem, ...actorItems, genericSqlServerItem, cameraItem, facereaderItem, webhookItem];
  
  // Group items by category (excluding workspace category)
  const categories: PaletteCategory[] = [
    {
      id: 'data-source',
      label: 'Data Source',
      items: allItems.filter(item => item.category === 'data-source')
    },
    {
      id: 'queue',
      label: 'Queue',
      items: allItems.filter(item => item.category === 'queue')
    },
    {
      id: 'business-rule',
      label: 'Business Rule',
      items: allItems.filter(item => item.category === 'business-rule')
    },
    {
      id: 'actions',
      label: 'Actions',
      items: allItems.filter(item => item.category === 'actions')
    },
    {
      id: 'miscellaneous',
      label: 'Miscellaneous',
      items: allItems.filter(item => item.category === 'miscellaneous')
    }
  ];
  
  // Merge loading and error states
  const isLoading = streamsLoading || actorsLoading;
  const error = streamsError || actorsError;
  const refetch = () => {
    refetchStreams();
    refetchActors();
  };

  const toggleCategory = (categoryId: string) => {
    setExpandedCategories(prev => {
      const newSet = new Set(prev);
      if (newSet.has(categoryId)) {
        newSet.delete(categoryId);
      } else {
        newSet.add(categoryId);
      }
      return newSet;
    });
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
      
      {/* Palette Items - Categorized */}
      {!isLoading && (
        <div className="space-y-2">
          {categories.map((category) => (
            <div key={category.id} className="bg-gray-50/50 rounded-lg border border-gray-200/60 overflow-hidden">
              {/* Category Header */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  toggleCategory(category.id);
                }}
                onMouseDown={(e) => e.stopPropagation()}
                className="w-full flex items-center justify-between p-2 hover:bg-gray-100/70 transition-colors"
              >
                <div className="flex items-center gap-2">
                  {expandedCategories.has(category.id) ? (
                    <ChevronDown className="w-3 h-3 text-gray-500" />
                  ) : (
                    <ChevronRight className="w-3 h-3 text-gray-500" />
                  )}
                  <span className="text-[10px] font-bold text-gray-700 uppercase tracking-wide">
                    {category.label}
                  </span>
                </div>
              </button>

              {/* Category Items */}
              {expandedCategories.has(category.id) && category.items.length > 0 && (
                <div className="space-y-1 pb-2 px-1">
                  {category.items.map((item) => {
                    // Highlight the generic queue object
                    const isGenericQueue = item.id === 'generic-stream';
                    
                    return (
                      <div
                        key={item.id}
                        className={`flex items-center gap-2 p-2 rounded cursor-grab border transition-colors ${
                          isGenericQueue
                            ? 'bg-blue-50 hover:bg-blue-100 border-blue-300 shadow-sm'
                            : 'bg-gray-50 hover:bg-gray-100 border-gray-200'
                        }`}
                        draggable
                        onDragStart={(e) => handleItemDragStart(e, item)}
                        onMouseDown={(e) => e.stopPropagation()}
                        title={item.description}
                      >
                        <div className={`flex-shrink-0 ${isGenericQueue ? 'text-blue-600' : 'text-gray-600'}`}>
                          {item.icon}
                        </div>
                        <span className={`text-xs select-none truncate ${isGenericQueue ? 'text-blue-700 font-semibold' : 'text-gray-700'}`}>
                          {item.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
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
