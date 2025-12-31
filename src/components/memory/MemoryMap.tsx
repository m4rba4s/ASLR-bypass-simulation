import { useMemo } from 'react';
import type { MemorySegment, MemoryRegion } from '@/types';
import { getRegionColor, formatAddress } from '@/utils/address';
import { Card } from '@/components/common';

interface MemoryMapProps {
  segments: MemorySegment[];
  highlightRegion?: MemoryRegion;
  className?: string;
}

export function MemoryMap({
  segments,
  highlightRegion,
  className = '',
}: MemoryMapProps) {
  // Sort segments by address (high to low for typical memory layout)
  const sortedSegments = useMemo(() => {
    return [...segments].sort((a, b) => {
      if (a.baseAddress > b.baseAddress) return -1;
      if (a.baseAddress < b.baseAddress) return 1;
      return 0;
    });
  }, [segments]);

  return (
    <Card title="Memory Map" className={className} padding="none">
      <div className="p-4 space-y-1">
        {/* High memory indicator */}
        <div className="text-center text-text-secondary text-xs mb-2">
          High Memory (0xffff...)
        </div>

        {/* Segments */}
        {sortedSegments.map((segment, index) => {
          const color = getRegionColor(segment.region);
          const isHighlighted = segment.region === highlightRegion;

          return (
            <div
              key={index}
              className={`
                relative flex items-center gap-3 p-3 rounded-lg
                border transition-all duration-200
                ${isHighlighted
                  ? 'border-accent-primary bg-accent-primary/10'
                  : 'border-border-color bg-bg-secondary/30 hover:bg-bg-secondary/50'
                }
              `}
              style={isHighlighted ? { borderColor: color } : undefined}
            >
              {/* Region color indicator */}
              <div
                className="w-1 h-full absolute left-0 top-0 rounded-l-lg"
                style={{ backgroundColor: color }}
              />

              {/* Content */}
              <div className="flex-1 ml-2">
                <div className="flex items-center justify-between">
                  <span
                    className="font-mono text-sm font-medium"
                    style={{ color }}
                  >
                    {segment.name}
                  </span>
                  <span className="text-text-secondary text-xs font-mono">
                    {segment.permissions}
                  </span>
                </div>
                <div className="text-text-secondary text-xs font-mono mt-1">
                  {formatAddress(segment.baseAddress, 12)} -{' '}
                  {formatAddress(segment.baseAddress + segment.size, 12)}
                </div>
              </div>

              {/* ASLR indicator */}
              {segment.isRandomized && (
                <span className="text-accent-warning text-xs">ASLR</span>
              )}
            </div>
          );
        })}

        {/* Low memory indicator */}
        <div className="text-center text-text-secondary text-xs mt-2">
          Low Memory (0x0000...)
        </div>
      </div>

      {/* Legend */}
      <div className="px-4 py-2 border-t border-border-color">
        <div className="flex flex-wrap gap-3 text-xs">
          {Array.from(new Set(segments.map((s) => s.region))).map((region) => (
            <div key={region} className="flex items-center gap-1.5">
              <div
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: getRegionColor(region) }}
              />
              <span className="text-text-secondary">{region}</span>
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}

interface MemoryLayoutDiagramProps {
  is32Bit?: boolean;
  className?: string;
}

export function MemoryLayoutDiagram({
  is32Bit = false,
  className = '',
}: MemoryLayoutDiagramProps) {
  const regions = is32Bit
    ? [
        { name: 'Kernel', start: '0xc0000000', color: '#6b7280', height: 15 },
        { name: 'Stack', start: '0xbfffffff', color: '#ef4444', height: 10 },
        { name: 'Shared Libs', start: '0xb7000000', color: '#6366f1', height: 15 },
        { name: 'Heap', start: '0x08048000+', color: '#22c55e', height: 20 },
        { name: '.bss/.data', start: '', color: '#f59e0b', height: 10 },
        { name: '.text', start: '0x08048000', color: '#f59e0b', height: 10 },
        { name: 'Reserved', start: '0x00000000', color: '#374151', height: 20 },
      ]
    : [
        { name: 'Kernel', start: '0xffff800000000000', color: '#6b7280', height: 10 },
        { name: 'Stack', start: '0x7fffffffffff', color: '#ef4444', height: 8 },
        { name: 'Shared Libs', start: '0x7f0000000000', color: '#6366f1', height: 15 },
        { name: 'Heap', start: '(after binary)', color: '#22c55e', height: 20 },
        { name: 'Binary (PIE)', start: '0x555555550000', color: '#f59e0b', height: 12 },
        { name: 'Reserved', start: '0x000000000000', color: '#374151', height: 35 },
      ];

  return (
    <Card
      title={`${is32Bit ? '32-bit' : '64-bit'} Memory Layout`}
      className={className}
      padding="sm"
    >
      <div className="flex flex-col gap-0.5">
        {regions.map((region, i) => (
          <div
            key={i}
            className="flex items-center gap-2 px-2 py-1 rounded text-xs"
            style={{
              backgroundColor: `${region.color}20`,
              height: `${region.height * 2}px`,
            }}
          >
            <span
              className="font-mono font-medium"
              style={{ color: region.color }}
            >
              {region.name}
            </span>
            {region.start && (
              <span className="text-text-secondary/70 ml-auto font-mono">
                {region.start}
              </span>
            )}
          </div>
        ))}
      </div>

      <div className="mt-2 text-xs text-text-secondary text-center">
        {is32Bit ? '4GB address space' : '128TB user space (canonical)'}
      </div>
    </Card>
  );
}
