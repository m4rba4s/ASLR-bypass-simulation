/**
 * ASLR Simulation Engine
 * Simulates Address Space Layout Randomization behavior
 */

import type { ASLRConfig, MemoryRegion, MemorySegment } from '@/types';

const PAGE_SIZE = 0x1000n; // 4KB pages

/**
 * Generate a random bigint with specified bits of entropy
 */
function randomBigInt(entropyBits: number): bigint {
  if (entropyBits <= 0) return 0n;

  // Generate random value using multiple Math.random() calls for more bits
  let result = 0n;
  let bitsRemaining = entropyBits;

  while (bitsRemaining > 0) {
    const bitsThisRound = Math.min(bitsRemaining, 32);
    const randomValue = Math.floor(Math.random() * (2 ** bitsThisRound));
    result = (result << BigInt(bitsThisRound)) | BigInt(randomValue);
    bitsRemaining -= bitsThisRound;
  }

  return result;
}

/**
 * Generate page-aligned random offset
 */
function generatePageAlignedOffset(entropyBits: number): bigint {
  return randomBigInt(entropyBits) * PAGE_SIZE;
}

export class ASLRSimulator {
  private config: ASLRConfig;
  private bases: Map<MemoryRegion, bigint> = new Map();
  private segments: MemorySegment[] = [];

  constructor(config: ASLRConfig) {
    this.config = config;
    this.randomize();
  }

  /**
   * Randomize all memory region base addresses
   */
  randomize(): void {
    this.bases.clear();
    this.segments = [];

    if (this.config.is32Bit) {
      this.randomize32Bit();
    } else {
      this.randomize64Bit();
    }
  }

  private randomize64Bit(): void {
    // Typical 64-bit Linux memory layout (high to low)

    // Stack: top of 64-bit Linux user space (0x7ffc... - 0x7fff..., clamped to 22 bits of page-aligned entropy)
    const stackEntropy = Math.min(this.config.stackEntropy, 22);
    const stackBase = 0x7fffffff0000n - generatePageAlignedOffset(stackEntropy);
    this.bases.set('stack', stackBase);
    this.segments.push({
      name: '[stack]',
      region: 'stack',
      baseAddress: stackBase,
      size: 0x800000n, // 8MB
      permissions: 'rw-',
      isRandomized: stackEntropy > 0,
    });

    // libc: in shared library region
    const libcBase = 0x7f8000000000n + generatePageAlignedOffset(this.config.libcEntropy);
    this.bases.set('libc', libcBase);
    this.segments.push({
      name: 'libc.so.6',
      region: 'libc',
      baseAddress: libcBase,
      size: 0x200000n, // ~2MB
      permissions: 'r-x',
      isRandomized: this.config.libcEntropy > 0,
    });

    // Binary (PIE): in lower canonical addresses
    const binaryBase = 0x555555550000n + generatePageAlignedOffset(this.config.pieEntropy);
    this.bases.set('binary', binaryBase);
    this.segments.push({
      name: 'vulnerable',
      region: 'binary',
      baseAddress: binaryBase,
      size: 0x10000n, // 64KB
      permissions: 'r-x',
      isRandomized: this.config.pieEntropy > 0,
    });

    // Heap: after binary
    const heapBase = binaryBase + 0x200000n + generatePageAlignedOffset(this.config.heapEntropy);
    this.bases.set('heap', heapBase);
    this.segments.push({
      name: '[heap]',
      region: 'heap',
      baseAddress: heapBase,
      size: 0x21000n, // Initial heap
      permissions: 'rw-',
      isRandomized: this.config.heapEntropy > 0,
    });

    // VDSO
    const vdsoBase = stackBase + 0x1000n;
    this.bases.set('vdso', vdsoBase);
    this.segments.push({
      name: '[vdso]',
      region: 'vdso',
      baseAddress: vdsoBase,
      size: 0x1000n,
      permissions: 'r-x',
      isRandomized: this.config.stackEntropy > 0,
    });
  }

  private randomize32Bit(): void {
    // 32-bit Linux memory layout

    // Stack
    const stackBase = 0xbffff000n - generatePageAlignedOffset(this.config.stackEntropy);
    this.bases.set('stack', stackBase);
    this.segments.push({
      name: '[stack]',
      region: 'stack',
      baseAddress: stackBase,
      size: 0x800000n,
      permissions: 'rw-',
      isRandomized: this.config.stackEntropy > 0,
    });

    // libc
    const libcBase = 0xb7500000n + generatePageAlignedOffset(this.config.libcEntropy);
    this.bases.set('libc', libcBase);
    this.segments.push({
      name: 'libc.so.6',
      region: 'libc',
      baseAddress: libcBase,
      size: 0x1c0000n,
      permissions: 'r-x',
      isRandomized: this.config.libcEntropy > 0,
    });

    // Binary
    const binaryBase = 0x08048000n + generatePageAlignedOffset(this.config.pieEntropy);
    this.bases.set('binary', binaryBase);
    this.segments.push({
      name: 'vulnerable',
      region: 'binary',
      baseAddress: binaryBase,
      size: 0x10000n,
      permissions: 'r-x',
      isRandomized: this.config.pieEntropy > 0,
    });

    // Heap
    const heapBase = binaryBase + 0x100000n + generatePageAlignedOffset(this.config.heapEntropy);
    this.bases.set('heap', heapBase);
    this.segments.push({
      name: '[heap]',
      region: 'heap',
      baseAddress: heapBase,
      size: 0x21000n,
      permissions: 'rw-',
      isRandomized: this.config.heapEntropy > 0,
    });
  }

  /**
   * Get base address for a memory region
   */
  getBase(region: MemoryRegion): bigint {
    return this.bases.get(region) ?? 0n;
  }

  /**
   * Get address within a region
   */
  getAddress(region: MemoryRegion, offset: bigint): bigint {
    return this.getBase(region) + offset;
  }

  /**
   * Get all memory segments
   */
  getSegments(): MemorySegment[] {
    return [...this.segments];
  }

  /**
   * Get the ASLR config
   */
  getConfig(): ASLRConfig {
    return { ...this.config };
  }

  /**
   * Check if a guessed base address is correct
   */
  checkGuess(region: MemoryRegion, guess: bigint): boolean {
    const actual = this.bases.get(region);
    return actual !== undefined && actual === guess;
  }

  /**
   * Get entropy bits for a region
   */
  getEntropyBits(region: MemoryRegion): number {
    switch (region) {
      case 'stack':
        return this.config.stackEntropy;
      case 'heap':
        return this.config.heapEntropy;
      case 'libc':
        return this.config.libcEntropy;
      case 'binary':
        return this.config.pieEntropy;
      default:
        return 0;
    }
  }

  /**
   * Calculate the number of possible base addresses for a region
   */
  getPossibleBases(region: MemoryRegion): number {
    const entropy = this.getEntropyBits(region);
    return 2 ** entropy;
  }

  /**
   * Verify a leaked address matches expected region
   */
  verifyLeak(address: bigint, expectedRegion: MemoryRegion): boolean {
    const base = this.bases.get(expectedRegion);
    if (base === undefined) return false;

    const segment = this.segments.find((s) => s.region === expectedRegion);
    if (!segment) return false;

    return address >= base && address < base + segment.size;
  }
}

/**
 * Create a new ASLR simulator with the given preset
 */
export function createASLRSimulator(preset: ASLRConfig): ASLRSimulator {
  return new ASLRSimulator(preset);
}
