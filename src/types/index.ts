// Memory region types
export type MemoryRegion = 'stack' | 'heap' | 'libc' | 'binary' | 'vdso';

export interface MemorySegment {
  name: string;
  region: MemoryRegion;
  baseAddress: bigint;
  size: bigint;
  permissions: string;
  isRandomized: boolean;
}

export interface StackEntry {
  address: bigint;
  value: bigint;
  label?: string;
  isPointer: boolean;
  pointsTo?: MemoryRegion;
  isHidden: boolean;
}

// ASLR configuration
export interface ASLRConfig {
  stackEntropy: number;
  heapEntropy: number;
  libcEntropy: number;
  pieEntropy: number;
  is32Bit: boolean;
}

// Level system
export type LevelId = 1 | 2 | 3 | 4 | 5;

export type LevelStatus = 'locked' | 'available' | 'in_progress' | 'completed';

export interface LevelConfig {
  id: LevelId;
  title: string;
  subtitle: string;
  description: string;
  objective: string;
  hints: string[];
  realWorldExamples: string[];
}

export interface LevelState {
  id: LevelId;
  status: LevelStatus;
  attempts: number;
  hintsUsed: number;
  completedAt?: number;
}

// Game state
export interface GameState {
  currentLevel: LevelId;
  levels: Record<LevelId, LevelState>;
  totalScore: number;
}

// Terminal
export interface TerminalLine {
  id: string;
  type: 'input' | 'output' | 'error' | 'success' | 'info';
  content: string;
  timestamp: number;
}

// Format string simulation
export interface FormatStringResult {
  output: string;
  leakedValues: Array<{
    index: number;
    value: bigint;
    region?: MemoryRegion;
  }>;
  success: boolean;
}

// ROP chain
export interface ROPGadget {
  address: bigint;
  instructions: string;
  description: string;
}

export interface ROPChainEntry {
  type: 'gadget' | 'value' | 'address';
  value: bigint;
  label: string;
}

// Heap spray
export interface HeapBlock {
  address: bigint;
  size: number;
  isPayload: boolean;
  content: 'empty' | 'nop_sled' | 'shellcode';
}

// Validation result
export interface ValidationResult {
  isValid: boolean;
  message: string;
  details?: string;
}

// Animation states
export type AnimationState = 'idle' | 'running' | 'success' | 'failure';

// Address display options
export interface AddressDisplayOptions {
  showRandomBits: boolean;
  highlightRegion?: MemoryRegion;
  format: 'hex' | 'decimal';
}
