import { useMemo } from 'react';
import type { MemoryRegion } from '@/types';
import { getAddressSegments, getRegionColor, formatAddress } from '@/utils/address';

interface AddressDisplayProps {
  address: bigint;
  entropyBits?: number;
  is32Bit?: boolean;
  showRandomBits?: boolean;
  region?: MemoryRegion;
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  hidden?: boolean;
}

const sizeClasses = {
  sm: 'text-xs',
  md: 'text-sm',
  lg: 'text-base',
};

export function AddressDisplay({
  address,
  entropyBits = 28,
  is32Bit = false,
  showRandomBits = true,
  region,
  label,
  size = 'md',
  className = '',
  hidden = false,
}: AddressDisplayProps) {
  const segments = useMemo(() => {
    if (!showRandomBits) {
      const hex = address.toString(16).padStart(is32Bit ? 8 : 12, '0');
      return hex.split('').map((char) => ({
        value: char,
        isRandomized: false,
      }));
    }
    return getAddressSegments(address, entropyBits, is32Bit);
  }, [address, entropyBits, is32Bit, showRandomBits]);

  const regionColor = region ? getRegionColor(region) : undefined;

  if (hidden) {
    const hiddenLen = is32Bit ? 8 : 12;
    return (
      <span
        className={`font-mono ${sizeClasses[size]} ${className}`}
        style={{ color: regionColor }}
      >
        <span className="text-text-secondary">0x</span>
        <span className="text-text-secondary/50">{'?'.repeat(hiddenLen)}</span>
      </span>
    );
  }

  return (
    <span className={`font-mono ${sizeClasses[size]} inline-flex items-center gap-1 ${className}`}>
      {label && (
        <span className="text-text-secondary mr-1">{label}:</span>
      )}
      <span
        className="inline-flex"
        style={{ color: regionColor }}
        title={region ? `${region} address` : undefined}
      >
        <span className="text-text-secondary">0x</span>
        {segments.map((seg, i) => (
          <span
            key={i}
            className={
              seg.isRandomized
                ? 'text-accent-warning'
                : regionColor
                ? ''
                : 'text-text-primary'
            }
            title={seg.isRandomized ? 'ASLR randomized' : 'Fixed (page aligned)'}
          >
            {seg.value}
          </span>
        ))}
      </span>
    </span>
  );
}

interface AddressRangeDisplayProps {
  start: bigint;
  end: bigint;
  region: MemoryRegion;
  label: string;
  permissions?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function AddressRangeDisplay({
  start,
  end,
  region,
  label,
  permissions,
  size = 'md',
  className = '',
}: AddressRangeDisplayProps) {
  const regionColor = getRegionColor(region);

  return (
    <div
      className={`font-mono ${sizeClasses[size]} flex items-center gap-2 ${className}`}
    >
      <span
        className="w-2 h-2 rounded-full"
        style={{ backgroundColor: regionColor }}
      />
      <span className="text-text-primary min-w-[100px]">{label}</span>
      <span className="text-text-secondary">
        {formatAddress(start)} - {formatAddress(end)}
      </span>
      {permissions && (
        <span className="text-accent-primary ml-2">[{permissions}]</span>
      )}
    </div>
  );
}

interface HexBytesDisplayProps {
  bytes: number[];
  highlightIndices?: number[];
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function HexBytesDisplay({
  bytes,
  highlightIndices = [],
  size = 'md',
  className = '',
}: HexBytesDisplayProps) {
  return (
    <span className={`font-mono ${sizeClasses[size]} ${className}`}>
      {bytes.map((byte, i) => (
        <span
          key={i}
          className={
            highlightIndices.includes(i)
              ? 'text-accent-warning bg-accent-warning/20 px-0.5 rounded'
              : 'text-text-primary'
          }
        >
          {byte.toString(16).padStart(2, '0')}
          {i < bytes.length - 1 && ' '}
        </span>
      ))}
    </span>
  );
}

interface CompareAddressesProps {
  original: bigint;
  modified: bigint;
  is32Bit?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function CompareAddresses({
  original,
  modified,
  is32Bit = false,
  size = 'md',
  className = '',
}: CompareAddressesProps) {
  const padLen = is32Bit ? 8 : 12;
  const origHex = original.toString(16).padStart(padLen, '0');
  const modHex = modified.toString(16).padStart(padLen, '0');

  return (
    <div className={`font-mono ${sizeClasses[size]} space-y-1 ${className}`}>
      <div className="flex items-center gap-2">
        <span className="text-text-secondary w-20">Original:</span>
        <span className="text-text-primary">0x{origHex}</span>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-text-secondary w-20">Modified:</span>
        <span>
          <span className="text-text-secondary">0x</span>
          {modHex.split('').map((char, i) => (
            <span
              key={i}
              className={
                char !== origHex[i]
                  ? 'text-accent-success bg-accent-success/20 px-0.5'
                  : 'text-text-primary'
              }
            >
              {char}
            </span>
          ))}
        </span>
      </div>
    </div>
  );
}
