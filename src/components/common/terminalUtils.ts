import type { TerminalLine } from '@/types';

/**
 * Helper to create terminal lines
 */
export function createTerminalLine(
  type: TerminalLine['type'],
  content: string
): TerminalLine {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`,
    type,
    content,
    timestamp: Date.now(),
  };
}
