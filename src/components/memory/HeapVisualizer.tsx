import { useMemo } from 'react';
import type { HeapBlock } from '@/types';
import { Card } from '@/components/common';

interface HeapVisualizerProps {
  blocks: HeapBlock[];
  totalSize: bigint;
  usedSize: bigint;
  className?: string;
}

export function HeapVisualizer({
  blocks,
  totalSize,
  usedSize,
  className = '',
}: HeapVisualizerProps) {
  const coverage = useMemo(() => {
    if (totalSize === 0n) return 0;
    return Number((usedSize * 100n) / totalSize);
  }, [totalSize, usedSize]);

  // Generate a grid representation
  const gridSize = 256; // 16x16 grid
  const cellSize = Number(totalSize) / gridSize;

  const grid = useMemo(() => {
    const cells: Array<'empty' | 'nop_sled' | 'shellcode'> = Array(gridSize).fill('empty');

    blocks.forEach((block) => {
      const startCell = Math.floor(Number(block.address) / cellSize) % gridSize;
      const endCell = Math.min(
        startCell + Math.ceil(block.size / cellSize),
        gridSize
      );

      for (let i = startCell; i < endCell; i++) {
        cells[i] = block.content;
      }
    });

    return cells;
  }, [blocks, cellSize]);

  return (
    <Card title="Heap Memory" className={className} padding="none">
      {/* Stats bar */}
      <div className="px-4 py-3 border-b border-border-color">
        <div className="flex items-center justify-between mb-2">
          <span className="text-text-secondary text-sm">Coverage</span>
          <span className="text-text-primary font-mono">
            {coverage.toFixed(1)}%
          </span>
        </div>

        {/* Progress bar */}
        <div className="h-2 bg-bg-secondary rounded-full overflow-hidden">
          <div
            className="h-full transition-all duration-300 ease-out"
            style={{
              width: `${Math.min(coverage, 100)}%`,
              background:
                coverage >= 90
                  ? '#22c55e'
                  : coverage >= 50
                  ? '#f59e0b'
                  : '#ef4444',
            }}
          />
        </div>

        <div className="flex justify-between text-xs text-text-secondary mt-1">
          <span>0%</span>
          <span className="text-accent-warning">90% target</span>
          <span>100%</span>
        </div>
      </div>

      {/* Grid visualization */}
      <div className="p-4">
        <div className="grid grid-cols-16 gap-0.5">
          {grid.map((cell, i) => (
            <div
              key={i}
              className={`
                aspect-square rounded-sm transition-colors duration-100
                ${
                  cell === 'shellcode'
                    ? 'bg-accent-danger'
                    : cell === 'nop_sled'
                    ? 'bg-accent-warning/60'
                    : 'bg-bg-secondary'
                }
              `}
              title={`Block ${i}: ${cell}`}
            />
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="px-4 py-2 border-t border-border-color flex gap-4 text-xs">
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-bg-secondary" />
          <span className="text-text-secondary">Empty</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-accent-warning/60" />
          <span className="text-text-secondary">NOP Sled</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-3 h-3 rounded bg-accent-danger" />
          <span className="text-text-secondary">Shellcode</span>
        </div>
      </div>
    </Card>
  );
}

interface HeapSprayControlsProps {
  coverage: number;
  sprayCount: number;
  onSpray: (units: number) => void;
  onReset: () => void;
  disabled?: boolean;
  className?: string;
}

export function HeapSprayControls({
  coverage,
  sprayCount,
  onSpray,
  onReset,
  disabled = false,
  className = '',
}: HeapSprayControlsProps) {
  const presets = [
    { label: '+10 blocks', units: 10 },
    { label: '+50 blocks', units: 50 },
    { label: '+100 blocks', units: 100 },
    { label: '+500 blocks', units: 500 },
  ];

  return (
    <Card title="Heap Spray Controls" className={className}>
      <div className="space-y-4">
        {/* Stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-bg-secondary p-3 rounded-lg">
            <div className="text-text-secondary text-xs">Spray Count</div>
            <div className="text-text-primary font-mono text-lg">
              {sprayCount.toLocaleString()}
            </div>
          </div>
          <div className="bg-bg-secondary p-3 rounded-lg">
            <div className="text-text-secondary text-xs">Coverage</div>
            <div
              className="font-mono text-lg"
              style={{
                color:
                  coverage >= 90
                    ? '#22c55e'
                    : coverage >= 50
                    ? '#f59e0b'
                    : '#ef4444',
              }}
            >
              {coverage.toFixed(1)}%
            </div>
          </div>
        </div>

        {/* Spray buttons */}
        <div className="grid grid-cols-2 gap-2">
          {presets.map((preset) => (
            <button
              key={preset.units}
              onClick={() => onSpray(preset.units)}
              disabled={disabled || coverage >= 100}
              className="
                px-3 py-2 bg-accent-primary/20 text-accent-primary
                rounded-lg font-mono text-sm
                hover:bg-accent-primary/30 transition-colors
                disabled:opacity-50 disabled:cursor-not-allowed
              "
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Reset button */}
        <button
          onClick={onReset}
          disabled={disabled}
          className="
            w-full px-3 py-2 bg-bg-secondary text-text-secondary
            rounded-lg font-mono text-sm
            hover:bg-bg-card hover:text-text-primary transition-colors
            disabled:opacity-50 disabled:cursor-not-allowed
          "
        >
          Reset Heap
        </button>

        {/* Info */}
        {coverage >= 90 && (
          <div className="p-3 bg-accent-success/10 border border-accent-success/30 rounded-lg">
            <span className="text-accent-success text-sm">
              Target coverage reached! Random jump will likely hit payload.
            </span>
          </div>
        )}
      </div>
    </Card>
  );
}
