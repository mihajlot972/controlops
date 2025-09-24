'use client';

import React from 'react';
import { Database, MessageSquare, Phone, MessageCircle, User, FileText } from 'lucide-react';

export interface PaletteItem {
  id: string;
  type: 'database' | 'eventQueue' | 'call' | 'sms' | 'agent' | 'rule';
  label: string;
  icon: React.ReactNode;
}

const paletteItems: PaletteItem[] = [
  {
    id: 'database',
    type: 'database',
    label: 'Database',
    icon: <Database className="w-6 h-6" />,
  },
  {
    id: 'eventQueue',
    type: 'eventQueue',
    label: 'Event Queue',
    icon: <MessageSquare className="w-6 h-6" />,
  },
  {
    id: 'call',
    type: 'call',
    label: 'Call',
    icon: <Phone className="w-6 h-6" />,
  },
  {
    id: 'sms',
    type: 'sms',
    label: 'SMS',
    icon: <MessageCircle className="w-6 h-6" />,
  },
  {
    id: 'agent',
    type: 'agent',
    label: 'Agent',
    icon: <User className="w-6 h-6" />,
  },
  {
    id: 'rule',
    type: 'rule',
    label: 'Rule',
    icon: <FileText className="w-6 h-6" />,
  },
];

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
    e.dataTransfer.setData('application/json', JSON.stringify(item));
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
      
      <div className="space-y-2">
        {paletteItems.map((item) => (
          <div
            key={item.id}
            className="flex items-center gap-3 p-2 bg-gray-50 hover:bg-gray-100 rounded cursor-grab border border-gray-200 transition-colors"
            draggable
            onDragStart={(e) => handleItemDragStart(e, item)}
            onMouseDown={(e) => e.stopPropagation()} // Prevent palette drag when dragging items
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
    </div>
  );
};

export default Palette;
