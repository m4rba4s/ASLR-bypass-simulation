/**
 * ROP Chain Builder Simulation
 * Simulates Return-Oriented Programming chain construction
 */

import type { ROPGadget, ROPChainEntry, ValidationResult } from '@/types';
import { LIBC_OFFSETS } from '@/data/levels';
import { formatAddress } from '@/utils/address';

/**
 * Available gadgets in the simulated libc
 */
export const LIBC_GADGETS: Record<string, { offset: bigint; instructions: string; description: string }> = {
  popRdiRet: {
    offset: LIBC_OFFSETS.popRdiRet,
    instructions: 'pop rdi; ret',
    description: 'Pop value into RDI (first argument register)',
  },
  popRsiRet: {
    offset: LIBC_OFFSETS.popRsiRet,
    instructions: 'pop rsi; ret',
    description: 'Pop value into RSI (second argument register)',
  },
  popRdxRet: {
    offset: LIBC_OFFSETS.popRdxRet,
    instructions: 'pop rdx; ret',
    description: 'Pop value into RDX (third argument register)',
  },
  ret: {
    offset: LIBC_OFFSETS.ret,
    instructions: 'ret',
    description: 'Return gadget (stack alignment)',
  },
};

/**
 * ROP Chain Builder
 */
export class ROPChainBuilder {
  private libcBase: bigint;
  private chain: ROPChainEntry[] = [];

  constructor(libcBase: bigint) {
    this.libcBase = libcBase;
  }

  /**
   * Get address of a gadget
   */
  getGadgetAddress(name: string): bigint | null {
    const gadget = LIBC_GADGETS[name];
    if (!gadget) return null;
    return this.libcBase + gadget.offset;
  }

  /**
   * Get address of a libc function
   */
  getFunctionAddress(name: 'system' | 'execve' | 'puts' | 'printf'): bigint {
    const offset = LIBC_OFFSETS[name];
    return this.libcBase + offset;
  }

  /**
   * Get address of /bin/sh string in libc
   */
  getBinShAddress(): bigint {
    return this.libcBase + LIBC_OFFSETS.binsh;
  }

  /**
   * Add a gadget to the chain
   */
  addGadget(name: string): boolean {
    const address = this.getGadgetAddress(name);
    if (!address) return false;

    const gadget = LIBC_GADGETS[name];
    this.chain.push({
      type: 'gadget',
      value: address,
      label: gadget.instructions,
    });
    return true;
  }

  /**
   * Add a raw value to the chain
   */
  addValue(value: bigint, label: string): void {
    this.chain.push({
      type: 'value',
      value,
      label,
    });
  }

  /**
   * Add an address to the chain
   */
  addAddress(address: bigint, label: string): void {
    this.chain.push({
      type: 'address',
      value: address,
      label,
    });
  }

  /**
   * Get the current chain
   */
  getChain(): ROPChainEntry[] {
    return [...this.chain];
  }

  /**
   * Clear the chain
   */
  clear(): void {
    this.chain = [];
  }

  /**
   * Validate the chain for system("/bin/sh") execution
   */
  validateSystemBinSh(): ValidationResult {
    if (this.chain.length === 0) {
      return { isValid: false, message: 'Chain is empty' };
    }

    // Expected chain: pop rdi; ret | &"/bin/sh" | system
    // Or with alignment: ret | pop rdi; ret | &"/bin/sh" | system

    const expectedPatterns = [
      // Pattern 1: Direct
      [
        { gadget: 'popRdiRet' },
        { address: this.getBinShAddress() },
        { func: 'system' },
      ],
      // Pattern 2: With alignment
      [
        { gadget: 'ret' },
        { gadget: 'popRdiRet' },
        { address: this.getBinShAddress() },
        { func: 'system' },
      ],
    ];

    for (const pattern of expectedPatterns) {
      if (this.matchesPattern(pattern)) {
        return {
          isValid: true,
          message: 'Valid ROP chain! system("/bin/sh") will be executed.',
          details: this.generateChainDiagram(),
        };
      }
    }

    // Provide specific feedback
    const issues: string[] = [];

    // Check if we have pop rdi
    const hasPopRdi = this.chain.some(
      (e) => e.type === 'gadget' && e.label === 'pop rdi; ret'
    );
    if (!hasPopRdi) {
      issues.push('Missing "pop rdi; ret" gadget to set first argument');
    }

    // Check if we have /bin/sh address
    const binshAddr = this.getBinShAddress();
    const hasBinSh = this.chain.some(
      (e) => e.type === 'address' && e.value === binshAddr
    );
    if (!hasBinSh) {
      issues.push(`Missing "/bin/sh" address (${formatAddress(binshAddr)})`);
    }

    // Check if we have system
    const systemAddr = this.getFunctionAddress('system');
    const hasSystem = this.chain.some(
      (e) => e.value === systemAddr
    );
    if (!hasSystem) {
      issues.push(`Missing system() address (${formatAddress(systemAddr)})`);
    }

    // Check order
    if (hasPopRdi && hasBinSh && hasSystem) {
      issues.push('Check the order: pop rdi should come before /bin/sh, and system should be last');
    }

    return {
      isValid: false,
      message: 'Invalid ROP chain',
      details: issues.join('\n'),
    };
  }

  private matchesPattern(
    pattern: Array<{ gadget?: string; address?: bigint; func?: string }>
  ): boolean {
    if (this.chain.length !== pattern.length) return false;

    for (let i = 0; i < pattern.length; i++) {
      const expected = pattern[i];
      const actual = this.chain[i];

      if (expected.gadget) {
        const gadget = LIBC_GADGETS[expected.gadget];
        if (!gadget || actual.label !== gadget.instructions) return false;
      }

      if (expected.address !== undefined) {
        if (actual.value !== expected.address) return false;
      }

      if (expected.func) {
        const funcAddr = this.getFunctionAddress(expected.func as 'system' | 'execve' | 'puts' | 'printf');
        if (actual.value !== funcAddr) return false;
      }
    }

    return true;
  }

  /**
   * Generate ASCII diagram of the chain
   */
  generateChainDiagram(): string {
    const lines = ['ROP Chain Layout:', '═'.repeat(50)];

    for (let i = 0; i < this.chain.length; i++) {
      const entry = this.chain[i];
      const addr = formatAddress(entry.value);
      const type = entry.type.toUpperCase().padEnd(7);
      lines.push(`│ ${i}: [${type}] ${addr} │ ${entry.label}`);
    }

    lines.push('═'.repeat(50));
    lines.push('Execution: RSP walks down, executing each gadget');

    return lines.join('\n');
  }

  /**
   * Get available gadgets with their addresses
   */
  getAvailableGadgets(): ROPGadget[] {
    return Object.entries(LIBC_GADGETS).map(([_, info]) => ({
      address: this.libcBase + info.offset,
      instructions: info.instructions,
      description: info.description,
    }));
  }

  /**
   * Parse user input to build chain
   */
  parseChainInput(input: string): { success: boolean; error?: string } {
    this.clear();

    const lines = input.trim().split('\n').filter((l) => l.trim());

    for (const line of lines) {
      const trimmed = line.trim().toLowerCase();

      // Try to match gadget name
      if (trimmed.includes('pop rdi')) {
        this.addGadget('popRdiRet');
      } else if (trimmed.includes('pop rsi')) {
        this.addGadget('popRsiRet');
      } else if (trimmed.includes('pop rdx')) {
        this.addGadget('popRdxRet');
      } else if (trimmed === 'ret' || trimmed === 'ret;') {
        this.addGadget('ret');
      } else if (trimmed.includes('/bin/sh') || trimmed.includes('binsh')) {
        this.addAddress(this.getBinShAddress(), '"/bin/sh"');
      } else if (trimmed.includes('system')) {
        this.addAddress(this.getFunctionAddress('system'), 'system()');
      } else if (trimmed.includes('execve')) {
        this.addAddress(this.getFunctionAddress('execve'), 'execve()');
      } else if (trimmed.startsWith('0x')) {
        try {
          const value = BigInt(trimmed);
          this.addValue(value, 'raw value');
        } catch {
          return { success: false, error: `Invalid address: ${trimmed}` };
        }
      } else if (trimmed.length > 0) {
        return { success: false, error: `Unknown entry: ${line}` };
      }
    }

    return { success: true };
  }
}

/**
 * Create a helper for building common ROP chains
 */
export function createSystemBinShChain(libcBase: bigint): ROPChainEntry[] {
  const builder = new ROPChainBuilder(libcBase);

  // Add ret for stack alignment (16-byte on x64)
  builder.addGadget('ret');

  // pop rdi; ret - to set first argument
  builder.addGadget('popRdiRet');

  // Address of "/bin/sh" string
  builder.addAddress(builder.getBinShAddress(), '"/bin/sh"');

  // Address of system()
  builder.addAddress(builder.getFunctionAddress('system'), 'system()');

  return builder.getChain();
}
