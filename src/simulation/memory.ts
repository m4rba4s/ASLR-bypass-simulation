/**
 * Memory Simulation Engine
 * Simulates stack, heap, and other memory structures
 */

import type { StackEntry, HeapBlock } from '@/types';
import { ASLRSimulator } from './aslr';
import { LIBC_OFFSETS } from '@/data/levels';

/**
 * Simulated stack for format string exploitation
 */
export class StackSimulator {
  private entries: StackEntry[] = [];
  private aslr: ASLRSimulator;
  private stackPointer: bigint;

  constructor(aslr: ASLRSimulator) {
    this.aslr = aslr;
    this.stackPointer = aslr.getBase('stack') - 0x100n;
    this.initializeStack();
  }

  private initializeStack(): void {
    this.entries = [];

    // Build a realistic stack frame
    // Local variables, saved registers, return addresses, etc.

    const stackBase = this.stackPointer;
    const libcBase = this.aslr.getBase('libc');
    const binaryBase = this.aslr.getBase('binary');

    // Format string buffer (controlled input) - index 0
    this.entries.push({
      address: stackBase,
      value: 0x4141414141414141n, // Placeholder for format string
      label: 'format_string_buffer',
      isPointer: false,
      isHidden: false,
    });

    // Local variable - index 1
    this.entries.push({
      address: stackBase + 8n,
      value: 0x0n,
      label: 'local_var_1',
      isPointer: false,
      isHidden: true,
    });

    // Pointer to heap - index 2
    this.entries.push({
      address: stackBase + 16n,
      value: this.aslr.getBase('heap') + 0x10n,
      label: 'heap_ptr',
      isPointer: true,
      pointsTo: 'heap',
      isHidden: true,
    });

    // Stack cookie (canary) sits between local buffers and saved_rbp / ret_addr - index 3 (+0x18)
    this.entries.push({
      address: stackBase + 24n,
      value: BigInt(Math.floor(Math.random() * 2 ** 48)) << 8n, // Canary ends with \x00
      label: 'stack_canary',
      isPointer: false,
      isHidden: true,
    });

    // Saved RBP - index 4 (+0x20)
    this.entries.push({
      address: stackBase + 32n,
      value: stackBase + 0x200n,
      label: 'saved_rbp',
      isPointer: true,
      pointsTo: 'stack',
      isHidden: true,
    });

    // Return address to binary - index 5 (+0x28)
    this.entries.push({
      address: stackBase + 40n,
      value: binaryBase + 0x1234n,
      label: 'ret_addr (binary)',
      isPointer: true,
      pointsTo: 'binary',
      isHidden: true,
    });

    // Pointer into libc (__libc_start_main) - index 6 (+0x30)
    this.entries.push({
      address: stackBase + 48n,
      value: libcBase + 0x24083n, // Typical __libc_start_main offset
      label: '__libc_start_main+243',
      isPointer: true,
      pointsTo: 'libc',
      isHidden: true,
    });

    // Another libc pointer - index 7 (+0x38)
    this.entries.push({
      address: stackBase + 56n,
      value: libcBase + LIBC_OFFSETS.puts,
      label: 'puts@libc',
      isPointer: true,
      pointsTo: 'libc',
      isHidden: true,
    });

    // argc - index 8
    this.entries.push({
      address: stackBase + 64n,
      value: 1n,
      label: 'argc',
      isPointer: false,
      isHidden: true,
    });

    // argv[0] pointer - index 9
    this.entries.push({
      address: stackBase + 72n,
      value: stackBase + 0x400n,
      label: 'argv[0]',
      isPointer: true,
      pointsTo: 'stack',
      isHidden: true,
    });

    // envp - index 10
    this.entries.push({
      address: stackBase + 80n,
      value: stackBase + 0x500n,
      label: 'envp',
      isPointer: true,
      pointsTo: 'stack',
      isHidden: true,
    });

    // Padding/garbage - index 11-14
    for (let i = 0; i < 4; i++) {
      this.entries.push({
        address: stackBase + BigInt(88 + i * 8),
        value: BigInt(Math.floor(Math.random() * 2 ** 32)),
        label: `padding_${i}`,
        isPointer: false,
        isHidden: true,
      });
    }
  }

  /**
   * Get stack entries
   */
  getEntries(): StackEntry[] {
    return [...this.entries];
  }

  /**
   * Get value at a specific stack index
   */
  getValueAt(index: number): bigint | null {
    if (index < 0 || index >= this.entries.length) {
      return null;
    }
    return this.entries[index].value;
  }

  /**
   * Get entry at index
   */
  getEntryAt(index: number): StackEntry | null {
    if (index < 0 || index >= this.entries.length) {
      return null;
    }
    return { ...this.entries[index] };
  }

  /**
   * Reveal an entry (after successful leak)
   */
  revealEntry(index: number): void {
    if (index >= 0 && index < this.entries.length) {
      this.entries[index].isHidden = false;
    }
  }

  /**
   * Get the libc base from leaked values
   */
  getLibcBase(): bigint {
    return this.aslr.getBase('libc');
  }

  /**
   * Reset the stack
   */
  reset(): void {
    this.initializeStack();
  }
}

/**
 * Simulated heap for heap spray demonstration
 */
export class HeapSimulator {
  private blocks: HeapBlock[] = [];
  private aslr: ASLRSimulator;
  private totalSize: bigint = 0x40000000n; // 1GB addressable heap
  private usedSize: bigint = 0n;
  private sprayUnitSize: number = 0x10000; // 64KB spray unit

  constructor(aslr: ASLRSimulator) {
    this.aslr = aslr;
  }

  /**
   * Spray the heap with payload
   * Returns the coverage percentage
   */
  spray(units: number): { coverage: number; blocksAdded: number } {
    const blocksToAdd: HeapBlock[] = [];
    let currentAddress = this.aslr.getBase('heap') + this.usedSize;

    for (let i = 0; i < units; i++) {
      if (this.usedSize >= this.totalSize) break;

      blocksToAdd.push({
        address: currentAddress,
        size: this.sprayUnitSize,
        isPayload: true,
        content: 'nop_sled',
      });

      // Add shellcode at end of NOP sled
      blocksToAdd.push({
        address: currentAddress + BigInt(this.sprayUnitSize - 0x100),
        size: 0x100,
        isPayload: true,
        content: 'shellcode',
      });

      currentAddress += BigInt(this.sprayUnitSize);
      this.usedSize += BigInt(this.sprayUnitSize);
    }

    this.blocks.push(...blocksToAdd);

    const coverage = Number((this.usedSize * 100n) / this.totalSize);
    return {
      coverage: Math.min(coverage, 100),
      blocksAdded: blocksToAdd.length,
    };
  }

  /**
   * Get current coverage percentage
   */
  getCoverage(): number {
    return Math.min(Number((this.usedSize * 100n) / this.totalSize), 100);
  }

  /**
   * Get all heap blocks
   */
  getBlocks(): HeapBlock[] {
    return [...this.blocks];
  }

  /**
   * Check if a random jump would hit payload
   */
  checkRandomJump(): { success: boolean; address: bigint } {
    const heapBase = this.aslr.getBase('heap');
    const randomOffset = BigInt(Math.floor(Math.random() * Number(this.totalSize)));
    const jumpAddress = heapBase + randomOffset;

    // Check if address lands in any payload block
    const success = this.blocks.some((block) => {
      return jumpAddress >= block.address && jumpAddress < block.address + BigInt(block.size);
    });

    return { success, address: jumpAddress };
  }

  /**
   * Reset heap
   */
  reset(): void {
    this.blocks = [];
    this.usedSize = 0n;
  }

  /**
   * Get heap stats
   */
  getStats(): { totalSize: bigint; usedSize: bigint; blockCount: number } {
    return {
      totalSize: this.totalSize,
      usedSize: this.usedSize,
      blockCount: this.blocks.length,
    };
  }
}

/**
 * Simulated GOT (Global Offset Table)
 */
export class GOTSimulator {
  private entries: Map<string, bigint> = new Map();
  private aslr: ASLRSimulator;

  constructor(aslr: ASLRSimulator) {
    this.aslr = aslr;
    this.initializeGOT();
  }

  private initializeGOT(): void {
    const libcBase = this.aslr.getBase('libc');

    // Populate GOT with resolved libc addresses
    this.entries.set('puts', libcBase + LIBC_OFFSETS.puts);
    this.entries.set('printf', libcBase + LIBC_OFFSETS.printf);
    this.entries.set('system', libcBase + LIBC_OFFSETS.system);
    this.entries.set('execve', libcBase + LIBC_OFFSETS.execve);
  }

  /**
   * Get a GOT entry
   */
  getEntry(name: string): bigint | null {
    return this.entries.get(name) ?? null;
  }

  /**
   * Get all GOT entries
   */
  getAllEntries(): Map<string, bigint> {
    return new Map(this.entries);
  }

  /**
   * Verify calculated libc base is correct
   */
  verifyLibcBase(calculatedBase: bigint): boolean {
    return calculatedBase === this.aslr.getBase('libc');
  }

  /**
   * Get actual libc base for verification
   */
  getActualLibcBase(): bigint {
    return this.aslr.getBase('libc');
  }

  /**
   * Reset GOT
   */
  reset(): void {
    this.initializeGOT();
  }
}
