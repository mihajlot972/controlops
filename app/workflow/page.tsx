'use client';

import React, { useState } from 'react';
import Palette from '../../components/Palette';
import Canvas from '../../components/Canvas';

export default function WorkflowPage() {
  const [palettePosition, setPalettePosition] = useState({ x: 20, y: 100 });

  return (
    <div className="fixed inset-0 bg-gray-50">
      {/* Main Canvas */}
      <Canvas className="w-full h-full" />
      
      {/* Floating Palette */}
      <Palette 
        position={palettePosition}
        onPositionChange={setPalettePosition}
      />
    </div>
  );
}
