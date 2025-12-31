import { useState, useCallback, useMemo } from 'react';
import type { ASLRConfig, MemoryRegion } from '@/types';
import { ASLRSimulator } from '@/simulation/aslr';
import { StackSimulator, HeapSimulator, GOTSimulator } from '@/simulation/memory';
import { ASLR_PRESETS } from '@/data/levels';

export function useMemory(preset: keyof typeof ASLR_PRESETS = 'linux-64') {
  const [aslrConfig] = useState<ASLRConfig>(ASLR_PRESETS[preset]);

  const [aslr, setAslr] = useState(() => new ASLRSimulator(aslrConfig));
  const [stack, setStack] = useState(() => new StackSimulator(aslr));
  const [heap, setHeap] = useState(() => new HeapSimulator(aslr));
  const [got, setGot] = useState(() => new GOTSimulator(aslr));

  // Randomize all memory regions
  const randomize = useCallback(() => {
    const newAslr = new ASLRSimulator(aslrConfig);
    setAslr(newAslr);
    setStack(new StackSimulator(newAslr));
    setHeap(new HeapSimulator(newAslr));
    setGot(new GOTSimulator(newAslr));
  }, [aslrConfig]);

  // Get base address for a region
  const getBase = useCallback(
    (region: MemoryRegion) => aslr.getBase(region),
    [aslr]
  );

  // Get all memory segments
  const segments = useMemo(() => aslr.getSegments(), [aslr]);

  // Get stack entries
  const stackEntries = useMemo(() => stack.getEntries(), [stack]);

  // Get heap stats
  const heapStats = useMemo(() => heap.getStats(), [heap]);

  return {
    aslr,
    stack,
    heap,
    got,
    segments,
    stackEntries,
    heapStats,
    config: aslrConfig,
    randomize,
    getBase,
  };
}
