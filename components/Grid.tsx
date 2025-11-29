import React, { useCallback, useMemo } from 'react';
import { GRID_SIZE, CELL_SIZE } from '../constants';
import { Pixel } from '../types';

interface GridProps {
  pixels: Map<string, Pixel>;
  pendingPixels: Map<string, Pixel>;
  onPixelClick: (x: number, y: number) => void;
  scale: number;
}

const Grid: React.FC<GridProps> = ({ pixels, pendingPixels, onPixelClick, scale }) => {
  
  // Create an array of indices to render the grid
  const gridCells = useMemo(() => {
    const cells = [];
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        cells.push({ x, y });
      }
    }
    return cells;
  }, []);

  return (
    <div 
      className="bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden relative"
      style={{
        width: GRID_SIZE * CELL_SIZE * scale,
        height: GRID_SIZE * CELL_SIZE * scale,
        display: 'grid',
        gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
        gridTemplateRows: `repeat(${GRID_SIZE}, 1fr)`,
      }}
    >
      {gridCells.map(({ x, y }) => {
        const key = `${x},${y}`;
        // Prioritize pending pixels over confirmed pixels
        const pending = pendingPixels.get(key);
        const confirmed = pixels.get(key);
        const pixelData = pending || confirmed;
        
        const bgColor = pixelData ? pixelData.color : 'transparent';
        const isPending = !!pending;

        return (
          <div
            key={key}
            onClick={() => onPixelClick(x, y)}
            className={`w-full h-full border-[0.5px] border-slate-800 box-border cursor-pointer hover:border-slate-400 transition-colors duration-75 ${isPending ? 'animate-pulse' : ''}`}
            style={{
              backgroundColor: bgColor,
              // If it's a pending pixel, give it a slight transparency or effect
              opacity: isPending ? 0.8 : 1
            }}
            title={`(${x}, ${y}) ${pixelData?.owner ? `by ${pixelData.owner.slice(0,6)}...` : ''}`}
          />
        );
      })}
    </div>
  );
};

export default Grid;
