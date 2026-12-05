/* eslint-disable @typescript-eslint/no-unused-vars */
import React, { useState } from 'react';
import { Map, ChevronDown } from 'lucide-react';
import { MAP_TILE_LAYERS } from '@/types/map';
import { TILE_LAYER_ICONS, DefaultLayerIcon } from './marker-icons';

interface TerrainSelectorProps {
  currentTerrain: string;
  onTerrainChange: (terrainId: string) => void;
}

export function TerrainSelector({ currentTerrain, onTerrainChange }: TerrainSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const currentLayer = Object.values(MAP_TILE_LAYERS).find(layer => layer.id === currentTerrain) || MAP_TILE_LAYERS.STREETS;
  const CurrentIcon = TILE_LAYER_ICONS[currentLayer.id] ?? DefaultLayerIcon;

  return (
    <div className="absolute top-4 left-4 z-[1000]">
      <div className="relative">
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="cursor-pointer flex items-center space-x-2 bg-surface px-3 py-2 rounded-lg shadow-lg border border-gray-200 hover:shadow-xl transition-all duration-200 hover:scale-105"
          title="Change map style"
        >
          <CurrentIcon className="w-4 h-4 text-gray-600" aria-hidden="true" />
          <span className="text-sm font-medium text-gray-700">{currentLayer.name}</span>
          <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </button>

        {isOpen && (
          <>
            {/* Backdrop */}
            <div 
              className="fixed inset-0 z-[-1]" 
              onClick={() => setIsOpen(false)}
            />
            
            {/* Dropdown */}
            <div className="absolute top-full left-0 mt-2 w-48 bg-surface rounded-xl shadow-xl border border-gray-200 overflow-hidden">
              <div className="p-2">
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide px-2 py-1 mb-1">
                  Map Styles
                </h3>
                
                <div className="space-y-1">
                  {Object.values(MAP_TILE_LAYERS).map((layer) => {
                    const LayerIcon = TILE_LAYER_ICONS[layer.id] ?? DefaultLayerIcon;
                    return (
                    <button
                      key={layer.id}
                      onClick={() => {
                        onTerrainChange(layer.id);
                        setIsOpen(false);
                      }}
                      className={`w-full flex items-center space-x-3 px-2 py-2 rounded-lg text-left transition-colors ${
                        currentTerrain === layer.id
                          ? 'bg-primary text-white'
                          : 'hover:bg-gray-100 text-gray-700'
                      }`}
                    >
                      <LayerIcon className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium">{layer.name}</div>
                        {layer.id === 'satellite' && (
                          <div className="text-xs opacity-75">High resolution imagery</div>
                        )}
                        {layer.id === 'terrain' && (
                          <div className="text-xs opacity-75">Elevation details</div>
                        )}
                        {layer.id === 'dark' && (
                          <div className="text-xs opacity-75">Night mode friendly</div>
                        )}
                      </div>
                      {currentTerrain === layer.id && (
                        <div className="w-2 h-2 bg-surface rounded-full flex-shrink-0" />
                      )}
                    </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
