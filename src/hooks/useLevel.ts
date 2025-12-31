import { useState, useCallback } from 'react';
import type { LevelId } from '@/types';
import { LEVEL_CONFIGS } from '@/data/levels';

export function useLevel(initialLevel: LevelId = 1) {
  const [currentLevel, setCurrentLevel] = useState<LevelId>(initialLevel);
  const [attempts, setAttempts] = useState(0);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [isComplete, setIsComplete] = useState(false);

  const config = LEVEL_CONFIGS[currentLevel];

  const nextLevel = useCallback(() => {
    if (currentLevel < 5) {
      const next = (currentLevel + 1) as LevelId;
      setCurrentLevel(next);
      setAttempts(0);
      setHintsUsed(0);
      setIsComplete(false);
    }
  }, [currentLevel]);

  const previousLevel = useCallback(() => {
    if (currentLevel > 1) {
      const prev = (currentLevel - 1) as LevelId;
      setCurrentLevel(prev);
      setAttempts(0);
      setHintsUsed(0);
      setIsComplete(false);
    }
  }, [currentLevel]);

  const goToLevel = useCallback((level: LevelId) => {
    setCurrentLevel(level);
    setAttempts(0);
    setHintsUsed(0);
    setIsComplete(false);
  }, []);

  const incrementAttempts = useCallback(() => {
    setAttempts((a) => a + 1);
  }, []);

  const useHint = useCallback(() => {
    if (hintsUsed < config.hints.length) {
      setHintsUsed((h) => h + 1);
      return config.hints[hintsUsed];
    }
    return null;
  }, [hintsUsed, config.hints]);

  const markComplete = useCallback(() => {
    setIsComplete(true);
  }, []);

  const reset = useCallback(() => {
    setAttempts(0);
    setHintsUsed(0);
    setIsComplete(false);
  }, []);

  return {
    currentLevel,
    config,
    attempts,
    hintsUsed,
    hintsRemaining: config.hints.length - hintsUsed,
    isComplete,
    isLastLevel: currentLevel === 5,
    isFirstLevel: currentLevel === 1,
    nextLevel,
    previousLevel,
    goToLevel,
    incrementAttempts,
    useHint,
    markComplete,
    reset,
  };
}
