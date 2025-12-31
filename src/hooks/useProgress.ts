import { useState, useCallback, useEffect } from 'react';
import type { LevelId, LevelStatus, GameState } from '@/types';

const STORAGE_KEY = 'aslr-simulator-progress';

const DEFAULT_STATE: GameState = {
  currentLevel: 1,
  levels: {
    1: { id: 1, status: 'available', attempts: 0, hintsUsed: 0 },
    2: { id: 2, status: 'locked', attempts: 0, hintsUsed: 0 },
    3: { id: 3, status: 'locked', attempts: 0, hintsUsed: 0 },
    4: { id: 4, status: 'locked', attempts: 0, hintsUsed: 0 },
    5: { id: 5, status: 'locked', attempts: 0, hintsUsed: 0 },
  },
  totalScore: 0,
};

function loadProgress(): GameState {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      return JSON.parse(saved) as GameState;
    }
  } catch (e) {
    console.error('Failed to load progress:', e);
  }
  return DEFAULT_STATE;
}

function saveProgress(state: GameState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Failed to save progress:', e);
  }
}

export function useProgress() {
  const [gameState, setGameState] = useState<GameState>(loadProgress);

  // Save to localStorage on change
  useEffect(() => {
    saveProgress(gameState);
  }, [gameState]);

  // Get level statuses for display
  const getLevelStatuses = useCallback((): Record<LevelId, LevelStatus> => {
    return {
      1: gameState.levels[1].status,
      2: gameState.levels[2].status,
      3: gameState.levels[3].status,
      4: gameState.levels[4].status,
      5: gameState.levels[5].status,
    };
  }, [gameState]);

  // Complete a level
  const completeLevel = useCallback((levelId: LevelId) => {
    setGameState((prev) => {
      const newState = { ...prev };

      // Mark current level as completed
      newState.levels[levelId] = {
        ...prev.levels[levelId],
        status: 'completed',
        completedAt: Date.now(),
      };

      // Unlock next level
      const nextLevelId = (levelId + 1) as LevelId;
      if (nextLevelId <= 5 && newState.levels[nextLevelId].status === 'locked') {
        newState.levels[nextLevelId] = {
          ...prev.levels[nextLevelId],
          status: 'available',
        };
      }

      return newState;
    });
  }, []);

  // Start a level (mark as in_progress)
  const startLevel = useCallback((levelId: LevelId) => {
    setGameState((prev) => ({
      ...prev,
      currentLevel: levelId,
      levels: {
        ...prev.levels,
        [levelId]: {
          ...prev.levels[levelId],
          status: prev.levels[levelId].status === 'completed' ? 'completed' : 'in_progress',
        },
      },
    }));
  }, []);

  // Reset all progress
  const resetProgress = useCallback(() => {
    setGameState(DEFAULT_STATE);
  }, []);

  // Increment attempt count
  const incrementAttempts = useCallback((levelId: LevelId) => {
    setGameState((prev) => ({
      ...prev,
      levels: {
        ...prev.levels,
        [levelId]: {
          ...prev.levels[levelId],
          attempts: prev.levels[levelId].attempts + 1,
        },
      },
    }));
  }, []);

  // Use a hint
  const useHint = useCallback((levelId: LevelId) => {
    setGameState((prev) => ({
      ...prev,
      levels: {
        ...prev.levels,
        [levelId]: {
          ...prev.levels[levelId],
          hintsUsed: prev.levels[levelId].hintsUsed + 1,
        },
      },
    }));
  }, []);

  return {
    gameState,
    getLevelStatuses,
    completeLevel,
    startLevel,
    resetProgress,
    incrementAttempts,
    useHint,
  };
}
