/**
 * Address formatting and manipulation utilities
 */

import type { MemoryRegion } from '@/types';

/**
 * Format a bigint address as a hex string
 */
export function formatAddress(address: bigint, padLength: number = 16): string {
  const hex = address.toString(16);
  return '0x' + hex.padStart(padLength, '0');
}

/**
 * Format address with colored segments showing ASLR-randomized vs fixed bits
 * Returns an array of segments with their randomization status
 */
export function getAddressSegments(
  address: bigint,
  entropyBits: number,
  is32Bit: boolean
): Array<{ value: string; isRandomized: boolean }> {
  const totalBits = is32Bit ? 32 : 48; // Usable address bits
  const hex = address.toString(16).padStart(totalBits / 4, '0');

  // ASLR doesn't affect the lower 12 bits (page alignment)
  // Upper bits beyond entropy are also fixed
  const pageAlignedBits = 12;
  const fixedLowerNibbles = pageAlignedBits / 4; // 3 nibbles

  const segments: Array<{ value: string; isRandomized: boolean }> = [];

  // Calculate which nibbles are randomized
  // Entropy bits start at bit 12 and go up
  const randomizedNibbleStart = Math.floor((totalBits - entropyBits - pageAlignedBits) / 4);
  const randomizedNibbleEnd = hex.length - fixedLowerNibbles;

  for (let i = 0; i < hex.length; i++) {
    const isRandomized = i >= randomizedNibbleStart && i < randomizedNibbleEnd;
    segments.push({
      value: hex[i],
      isRandomized,
    });
  }

  return segments;
}

/**
 * Format address with spaces for readability
 * e.g., 0x7fff 1234 5678
 */
export function formatAddressSpaced(address: bigint, is32Bit: boolean = false): string {
  const padLength = is32Bit ? 8 : 12;
  const hex = address.toString(16).padStart(padLength, '0');

  // Group into 4-character chunks
  const chunks: string[] = [];
  for (let i = 0; i < hex.length; i += 4) {
    chunks.push(hex.slice(i, i + 4));
  }

  return '0x' + chunks.join(' ');
}

/**
 * Get the memory region color for display
 */
export function getRegionColor(region: MemoryRegion): string {
  const colors: Record<MemoryRegion, string> = {
    stack: '#ef4444', // red
    heap: '#22c55e', // green
    libc: '#38bdf8', // cyan accent
    binary: '#f59e0b', // amber
    vdso: '#8b5cf6', // purple
  };
  return colors[region];
}

/**
 * Get region name for display
 */
export function getRegionName(region: MemoryRegion): string {
  const names: Record<MemoryRegion, string> = {
    stack: 'Stack',
    heap: 'Heap',
    libc: 'libc',
    binary: 'Binary',
    vdso: 'VDSO',
  };
  return names[region];
}

/**
 * Determine which memory region an address belongs to
 */
export function identifyRegion(address: bigint): MemoryRegion | null {
  // These are typical 64-bit Linux address ranges (simplified)
  if (address >= 0x7ffc00000000n && address < 0x800000000000n) {
    return 'stack';
  }
  if (address >= 0x7f0000000000n && address < 0x7ffc00000000n) {
    return 'libc';
  }
  if (address >= 0x555500000000n && address < 0x600000000000n) {
    return 'binary';
  }
  if (address >= 0x500000000000n && address < 0x555500000000n) {
    return 'heap';
  }

  return null;
}

/**
 * Calculate base address from leaked address and known offset
 */
export function calculateBase(leakedAddress: bigint, offset: bigint): bigint {
  return leakedAddress - offset;
}

/**
 * Apply offset to base address
 */
export function applyOffset(baseAddress: bigint, offset: bigint): bigint {
  return baseAddress + offset;
}

/**
 * Convert bytes to little-endian bigint
 */
export function bytesToLittleEndian(bytes: number[]): bigint {
  let result = 0n;
  for (let i = 0; i < bytes.length; i++) {
    result |= BigInt(bytes[i]) << BigInt(i * 8);
  }
  return result;
}

/**
 * Convert bigint to little-endian bytes
 */
export function littleEndianToBytes(value: bigint, byteCount: number): number[] {
  const bytes: number[] = [];
  for (let i = 0; i < byteCount; i++) {
    bytes.push(Number((value >> BigInt(i * 8)) & 0xffn));
  }
  return bytes;
}

/**
 * Mask to get only the lower N bits
 */
export function maskLowerBits(value: bigint, bits: number): bigint {
  const mask = (1n << BigInt(bits)) - 1n;
  return value & mask;
}

/**
 * Check if two addresses have the same upper bytes (for partial overwrite)
 */
export function shareUpperBytes(addr1: bigint, addr2: bigint, sharedBytes: number): boolean {
  const shiftBits = BigInt(sharedBytes * 8);
  return (addr1 >> shiftBits) === (addr2 >> shiftBits);
}

/**
 * Generate a "hidden" address display (e.g., 0x7f?? ???? ????)
 */
export function hideAddress(address: bigint, revealLower: number = 0): string {
  const hex = address.toString(16).padStart(12, '0');
  const revealed = hex.slice(-revealLower) || '';
  const hidden = '?'.repeat(hex.length - revealLower);
  return '0x' + hidden + revealed;
}
