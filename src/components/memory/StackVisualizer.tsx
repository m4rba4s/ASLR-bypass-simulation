import { useMemo } from 'react';
import type { StackEntry } from '@/types';
import { MemoryCell } from './MemoryCell';
import { Card } from '@/components/common';

interface StackVisualizerProps {
  entries: StackEntry[];
  highlightedIndex?: number;
  onEntryClick?: (index: number, entry: StackEntry) => void;
  className?: string;
  title?: string;
  showLegend?: boolean;
}

export function StackVisualizer({
  entries,
  highlightedIndex,
  onEntryClick,
  className = '',
  title = 'Stack Memory',
  showLegend = true,
}: StackVisualizerProps) {
  // Count visible entries by region
  const regionCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    entries.forEach((entry) => {
      if (!entry.isHidden && entry.pointsTo) {
        counts[entry.pointsTo] = (counts[entry.pointsTo] || 0) + 1;
      }
    });
    return counts;
  }, [entries]);

  return (
    <Card
      title={title}
      subtitle="Click entries to inspect values"
      className={className}
      padding="none"
    >
      {/* Legend */}
      {showLegend && Object.keys(regionCounts).length > 0 && (
        <div className="px-4 py-2 border-b border-border-color flex flex-wrap gap-3">
          {Object.entries(regionCounts).map(([region, count]) => (
            <div key={region} className="flex items-center gap-1.5 text-xs">
              <div
                className="w-2 h-2 rounded-full"
                style={{
                  backgroundColor:
                    region === 'libc'
                      ? '#6366f1'
                      : region === 'stack'
                      ? '#ef4444'
                      : region === 'heap'
                      ? '#22c55e'
                      : region === 'binary'
                      ? '#f59e0b'
                      : '#8b5cf6',
                }}
              />
              <span className="text-text-secondary">
                {region}: {count}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Stack entries */}
      <div className="p-2 space-y-1 max-h-96 overflow-y-auto overflow-x-auto">
        {entries.map((entry, index) => (
          <div key={index} className="flex items-center gap-2">
            {/* Index indicator */}
            <span className="text-text-secondary text-xs w-6 text-right font-mono">
              {index}
            </span>

            {/* Memory cell */}
            <div className="flex-1">
              <MemoryCell
                address={entry.address}
                value={entry.value}
                label={entry.label}
                region={entry.pointsTo}
                isHighlighted={index === highlightedIndex}
                isHidden={entry.isHidden}
                onClick={() => onEntryClick?.(index, entry)}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div className="px-4 py-2 border-t border-border-color bg-bg-secondary/30 text-xs text-text-secondary">
        <span className="text-accent-warning">Yellow</span> = ASLR randomized |{' '}
        <span className="text-text-secondary/50">Hidden</span> = Not yet leaked
      </div>
    </Card>
  );
}

interface StackFrameProps {
  entries: StackEntry[];
  frameName: string;
  baseOffset: number;
  className?: string;
}

export function StackFrame({
  entries,
  frameName,
  baseOffset,
  className = '',
}: StackFrameProps) {
  return (
    <div className={`border border-border-color rounded-lg overflow-hidden ${className}`}>
      {/* Frame header */}
      <div className="bg-bg-secondary px-3 py-2 border-b border-border-color">
        <span className="font-mono text-sm text-text-primary">{frameName}</span>
        <span className="text-text-secondary text-xs ml-2">
          (RBP{baseOffset >= 0 ? '+' : ''}{baseOffset})
        </span>
      </div>

      {/* Frame entries */}
      <div className="p-2 space-y-0.5">
        {entries.map((entry, index) => (
          <div
            key={index}
            className="flex items-center gap-3 p-1.5 rounded font-mono text-xs hover:bg-bg-secondary/50"
          >
            <span className="text-text-secondary w-16">
              RBP{index * 8 >= 0 ? '+' : ''}{index * 8}
            </span>
            <span className="text-text-primary">
              {entry.isHidden
                ? '0x????????????????'
                : `0x${entry.value.toString(16).padStart(16, '0')}`}
            </span>
            {entry.label && (
              <span className="text-text-secondary/70 ml-auto">{entry.label}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
