/**
 * Safe Format String Parser
 * Simulates printf format string behavior WITHOUT executing real code
 */

import type { FormatStringResult, MemoryRegion } from '@/types';
import { sanitizeFormatString, validateFormatString } from '@/utils/sanitize';
import { formatAddress, identifyRegion } from '@/utils/address';
import { StackSimulator } from './memory';

interface ParseState {
  stackIndex: number;
  output: string[];
  leakedValues: FormatStringResult['leakedValues'];
}

/**
 * Format specifier handlers
 * Each handler reads from the simulated stack and formats the output
 */
const SPECIFIER_HANDLERS: Record<string, (stack: StackSimulator, state: ParseState, width?: number, position?: number) => void> = {
  'p': (stack, state, _width, position) => {
    const index = position !== undefined ? position - 1 : state.stackIndex++;
    const value = stack.getValueAt(index);

    if (value !== null) {
      state.output.push(formatAddress(value, 12));
      const region = identifyRegion(value);
      state.leakedValues.push({
        index,
        value,
        region: region ?? undefined,
      });
      stack.revealEntry(index);
    } else {
      state.output.push('(nil)');
    }
  },

  'x': (stack, state, width, position) => {
    const index = position !== undefined ? position - 1 : state.stackIndex++;
    const value = stack.getValueAt(index);

    if (value !== null) {
      const lower32 = value & 0xffffffffn;
      const formatted = lower32.toString(16).padStart(width || 1, '0');
      state.output.push(formatted);
      state.leakedValues.push({
        index,
        value: lower32,
        region: undefined,
      });
    } else {
      state.output.push('0');
    }
  },

  'X': (stack, state, width, position) => {
    const index = position !== undefined ? position - 1 : state.stackIndex++;
    const value = stack.getValueAt(index);

    if (value !== null) {
      const lower32 = value & 0xffffffffn;
      const formatted = lower32.toString(16).toUpperCase().padStart(width || 1, '0');
      state.output.push(formatted);
      state.leakedValues.push({
        index,
        value: lower32,
        region: undefined,
      });
    } else {
      state.output.push('0');
    }
  },

  'lx': (stack, state, width, position) => {
    const index = position !== undefined ? position - 1 : state.stackIndex++;
    const value = stack.getValueAt(index);

    if (value !== null) {
      const formatted = value.toString(16).padStart(width || 1, '0');
      state.output.push(formatted);
      const region = identifyRegion(value);
      state.leakedValues.push({
        index,
        value,
        region: region ?? undefined,
      });
      stack.revealEntry(index);
    } else {
      state.output.push('0');
    }
  },

  'd': (stack, state, _width, position) => {
    const index = position !== undefined ? position - 1 : state.stackIndex++;
    const value = stack.getValueAt(index);

    if (value !== null) {
      // Treat as signed 32-bit
      const lower32 = Number(value & 0xffffffffn);
      const signed = lower32 > 0x7fffffff ? lower32 - 0x100000000 : lower32;
      state.output.push(signed.toString());
    } else {
      state.output.push('0');
    }
  },

  'i': (stack, state, width, position) => {
    // Same as %d
    SPECIFIER_HANDLERS['d'](stack, state, width, position);
  },

  'u': (stack, state, _width, position) => {
    const index = position !== undefined ? position - 1 : state.stackIndex++;
    const value = stack.getValueAt(index);

    if (value !== null) {
      const lower32 = Number(value & 0xffffffffn);
      state.output.push(lower32.toString());
    } else {
      state.output.push('0');
    }
  },

  's': (stack, state, _width, position) => {
    const index = position !== undefined ? position - 1 : state.stackIndex++;
    const value = stack.getValueAt(index);

    if (value !== null && value !== 0n) {
      // Simulate reading string from pointer
      state.output.push(`[string@${formatAddress(value, 12)}]`);
    } else {
      state.output.push('(null)');
    }
  },

  'c': (stack, state, _width, position) => {
    const index = position !== undefined ? position - 1 : state.stackIndex++;
    const value = stack.getValueAt(index);

    if (value !== null) {
      const charCode = Number(value & 0xffn);
      if (charCode >= 32 && charCode < 127) {
        state.output.push(String.fromCharCode(charCode));
      } else {
        state.output.push(`\\x${charCode.toString(16).padStart(2, '0')}`);
      }
    } else {
      state.output.push('\\x00');
    }
  },

  'n': (_stack, state) => {
    // %n is blocked for security
    state.output.push('[%n BLOCKED - write primitive disabled]');
  },

  '%': (_stack, state) => {
    state.output.push('%');
  },
};

/**
 * Parse a format string specifier
 * Returns: { specifier, width, position, length }
 */
function parseSpecifier(
  format: string,
  startIndex: number
): { specifier: string; width?: number; position?: number; length: number } | null {
  let i = startIndex + 1; // Skip the %

  // Check for %%
  if (format[i] === '%') {
    return { specifier: '%', length: 2 };
  }

  // Check for position specifier (e.g., %5$p)
  let position: number | undefined;
  const posMatch = format.slice(i).match(/^(\d+)\$/);
  if (posMatch) {
    position = parseInt(posMatch[1], 10);
    i += posMatch[0].length;
  }

  // Check for flags (-, +, space, #, 0)
  while ('- +#0'.includes(format[i] || '')) {
    i++;
  }

  // Check for width
  let width: number | undefined;
  const widthMatch = format.slice(i).match(/^(\d+)/);
  if (widthMatch) {
    width = parseInt(widthMatch[1], 10);
    i += widthMatch[0].length;
  }

  // Check for precision
  if (format[i] === '.') {
    i++;
    const precMatch = format.slice(i).match(/^(\d+|\*)/);
    if (precMatch) {
      i += precMatch[0].length;
    }
  }

  // Check for length modifiers (l, ll, h, hh, etc.)
  let lengthMod = '';
  if (format[i] === 'l') {
    lengthMod = 'l';
    i++;
    if (format[i] === 'l') {
      lengthMod = 'll';
      i++;
    }
  } else if (format[i] === 'h') {
    i++;
    if (format[i] === 'h') {
      i++;
    }
  }

  // Get the conversion specifier
  const convSpec = format[i];
  if (!convSpec || !'diouxXeEfFgGaAcspn%'.includes(convSpec)) {
    return null;
  }

  const specifier = lengthMod + convSpec;

  return {
    specifier,
    width,
    position,
    length: i - startIndex + 1,
  };
}

/**
 * Parse and execute a format string against the simulated stack
 */
export function parseFormatString(input: string, stack: StackSimulator): FormatStringResult {
  // Validate input
  const validation = validateFormatString(input);
  if (!validation.valid) {
    return {
      output: validation.error || 'Invalid input',
      leakedValues: [],
      success: false,
    };
  }

  // Sanitize input
  const sanitized = sanitizeFormatString(input);

  const state: ParseState = {
    stackIndex: 0,
    output: [],
    leakedValues: [],
  };

  let i = 0;
  while (i < sanitized.length) {
    if (sanitized[i] === '%') {
      const parsed = parseSpecifier(sanitized, i);

      if (parsed) {
        // Find the handler
        let handler = SPECIFIER_HANDLERS[parsed.specifier];
        if (!handler && parsed.specifier.startsWith('l')) {
          // Try without length modifier
          handler = SPECIFIER_HANDLERS[parsed.specifier];
          if (!handler) {
            handler = SPECIFIER_HANDLERS[parsed.specifier.slice(1)];
          }
        }

        if (handler) {
          handler(stack, state, parsed.width, parsed.position);
        } else {
          state.output.push(`[unknown: %${parsed.specifier}]`);
        }

        i += parsed.length;
      } else {
        state.output.push('%');
        i++;
      }
    } else {
      // Regular character
      state.output.push(sanitized[i]);
      i++;
    }
  }

  // Check if any libc address was leaked
  const libcLeaked = state.leakedValues.some((v) => v.region === 'libc');

  return {
    output: state.output.join(''),
    leakedValues: state.leakedValues,
    success: libcLeaked,
  };
}

/**
 * Get a hint about what format string to use
 */
export function getFormatStringHint(level: number): string {
  switch (level) {
    case 1:
      return 'Try using %p to print pointer values from the stack';
    case 2:
      return 'Use %N$p to access a specific stack position (e.g., %6$p for position 6)';
    case 3:
      return 'Look for addresses starting with 0x7f... - these are typically libc addresses';
    default:
      return 'Experiment with different format specifiers';
  }
}

/**
 * Analyze leaked values to identify interesting addresses
 */
export function analyzeLeaks(
  leakedValues: FormatStringResult['leakedValues']
): Array<{ index: number; value: bigint; region: MemoryRegion; significance: string }> {
  const analyzed: Array<{
    index: number;
    value: bigint;
    region: MemoryRegion;
    significance: string;
  }> = [];

  for (const leak of leakedValues) {
    if (!leak.region) continue;

    let significance = '';
    switch (leak.region) {
      case 'libc':
        significance = 'CRITICAL: libc address - can calculate libc base!';
        break;
      case 'stack':
        significance = 'Stack address - useful for stack pivoting';
        break;
      case 'binary':
        significance = 'Binary address - can defeat PIE';
        break;
      case 'heap':
        significance = 'Heap address - useful for heap exploitation';
        break;
      default:
        significance = 'Unknown significance';
    }

    analyzed.push({
      index: leak.index,
      value: leak.value,
      region: leak.region,
      significance,
    });
  }

  return analyzed;
}
