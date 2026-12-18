import { type MemoryRegion } from '@/types';
import { getRegionColor } from '@/utils/address';

interface MemoryCellProps {
  address: bigint;
  value: bigint;
  label?: string;
  region?: MemoryRegion;
  isHighlighted?: boolean;
  isHidden?: boolean;
  onClick?: () => void;
  className?: string;
}

export function MemoryCell({
  address,
  value,
  label,
  region,
  isHighlighted = false,
  isHidden = false,
  onClick,
  className = '',
}: MemoryCellProps) {
  const regionColor = region ? getRegionColor(region) : undefined;

  return (
    <div
      className={`
        flex flex-wrap sm:flex-nowrap items-center gap-x-3 gap-y-1 p-2 rounded-lg font-mono text-xs sm:text-sm
        border transition-all duration-200
        ${isHighlighted
          ? 'border-accent-primary bg-accent-primary/10'
          : 'border-border-color bg-bg-secondary/50 hover:bg-bg-secondary'
        }
        ${onClick ? 'cursor-pointer' : ''}
        ${className}
      `}
      onClick={onClick}
      style={isHighlighted ? { borderColor: regionColor } : undefined}
    >
      {/* Address column */}
      <span className="text-text-secondary whitespace-nowrap tabular-nums shrink-0">
        0x{address.toString(16).padStart(12, '0')}
      </span>

      {/* Value column */}
      <span
        className="whitespace-nowrap tabular-nums shrink-0"
        style={{ color: regionColor }}
      >
        {isHidden ? (
          <span className="text-text-secondary/50">0x????????????</span>
        ) : (
          `0x${value.toString(16).padStart(12, '0')}`
        )}
      </span>

      {/* Label column */}
      {label && (
        <span className="text-text-secondary text-xs min-w-0 break-words sm:truncate">
          {label}
        </span>
      )}

      {/* Region indicator */}
      {region && !isHidden && (
        <span
          className="ml-auto shrink-0 text-xs px-2 py-0.5 rounded"
          style={{
            backgroundColor: `${regionColor}20`,
            color: regionColor,
          }}
        >
          {region}
        </span>
      )}
    </div>
  );
}

interface MemoryCellGridProps {
  baseAddress: bigint;
  values: Array<{ value: number; isPayload?: boolean }>;
  cellsPerRow?: number;
  highlightPayload?: boolean;
  className?: string;
}

export function MemoryCellGrid({
  baseAddress,
  values,
  cellsPerRow = 16,
  highlightPayload = true,
  className = '',
}: MemoryCellGridProps) {
  return (
    <div className={`font-mono text-xs ${className}`}>
      {/* Header row */}
      <div className="flex gap-1 mb-1 text-text-secondary">
        <span className="w-20 shrink-0">Address</span>
        {Array.from({ length: cellsPerRow }, (_, i) => (
          <span key={i} className="w-5 text-center">
            {i.toString(16).toUpperCase()}
          </span>
        ))}
      </div>

      {/* Data rows */}
      {Array.from({ length: Math.ceil(values.length / cellsPerRow) }, (_, rowIndex) => {
        const rowStart = rowIndex * cellsPerRow;
        const rowAddress = baseAddress + BigInt(rowStart);
        const rowValues = values.slice(rowStart, rowStart + cellsPerRow);

        return (
          <div key={rowIndex} className="flex gap-1 mb-0.5">
            <span className="w-20 shrink-0 text-text-secondary">
              {`0x${rowAddress.toString(16).padStart(8, '0')}`}
            </span>
            {rowValues.map((cell, i) => (
              <span
                key={i}
                className={`
                  w-5 text-center rounded
                  ${cell.isPayload && highlightPayload
                    ? 'bg-accent-danger/30 text-accent-danger'
                    : 'text-text-primary'
                  }
                `}
              >
                {cell.value.toString(16).padStart(2, '0')}
              </span>
            ))}
          </div>
        );
      })}
    </div>
  );
}
