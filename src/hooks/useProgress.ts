import { useState, useCallback, useEffect } from 'react';
import type { LevelId, LevelStatus, GameState } from '@/types';

const STORAGE_KEY = 'aslr-simulator-progress';
const FREE_EXPLORE_KEY = 'aslr-free-explore';
const VALID_LEVEL_IDS: readonly LevelId[] = [1, 2, 3, 4, 5];
const VALID_STATUSES: readonly LevelStatus[] = ['locked', 'available', 'in_progress', 'completed'];

function createDefaultState(): GameState {
  return {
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
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function safeNonNegInt(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0;
}

function loadProgress(): GameState {
  const fallback = createDefaultState();
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return fallback;
    const parsed: unknown = JSON.parse(saved);
    if (!isPlainRecord(parsed)) return fallback;

    const rawLevels = isPlainRecord(parsed.levels) ? parsed.levels : {};
    const sanitizedLevels = createDefaultState().levels;

    for (const id of VALID_LEVEL_IDS) {
      const entry = rawLevels[String(id)];
      if (!isPlainRecord(entry)) continue;
      const status = typeof entry.status === 'string' && (VALID_STATUSES as readonly string[]).includes(entry.status)
        ? (entry.status as LevelStatus)
        : sanitizedLevels[id].status;
      sanitizedLevels[id] = {
        id,
        status: id === 1 && status === 'locked' ? 'available' : status,
        attempts: safeNonNegInt(entry.attempts),
        hintsUsed: safeNonNegInt(entry.hintsUsed),
        ...(typeof entry.completedAt === 'number' && Number.isFinite(entry.completedAt) && entry.completedAt > 0
          ? { completedAt: Math.floor(entry.completedAt) }
          : {}),
      };
    }

    const rawCurr = parsed.currentLevel;
    const currentLevel: LevelId =
      typeof rawCurr === 'number' && (VALID_LEVEL_IDS as readonly number[]).includes(rawCurr)
        ? (rawCurr as LevelId)
        : 1;

    return {
      currentLevel,
      levels: sanitizedLevels,
      totalScore: safeNonNegInt(parsed.totalScore),
    };
  } catch (e) {
    console.error('Failed to load progress:', e);
  }
  return fallback;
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
  const [freeExplore, setFreeExplore] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(FREE_EXPLORE_KEY);
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });

  const toggleFreeExplore = useCallback(() => {
    setFreeExplore((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(FREE_EXPLORE_KEY, next ? '1' : '0');
      } catch {
        // ignore quota/private-mode errors
      }
      return next;
    });
  }, []);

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

  // Complete a level without mutating previous nested objects
  const completeLevel = useCallback((levelId: LevelId) => {
    setGameState((prev) => {
      const updatedLevels: Record<LevelId, GameState['levels'][LevelId]> = {
        ...prev.levels,
        [levelId]: {
          ...prev.levels[levelId],
          status: 'completed',
          completedAt: Date.now(),
        },
      };

      const nextLevelId = (levelId + 1) as LevelId;
      if (nextLevelId <= 5 && updatedLevels[nextLevelId].status === 'locked') {
        updatedLevels[nextLevelId] = {
          ...updatedLevels[nextLevelId],
          status: 'available',
        };
      }

      return {
        ...prev,
        levels: updatedLevels,
      };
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
    setGameState(createDefaultState());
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
    freeExplore,
    toggleFreeExplore,
    getLevelStatuses,
    completeLevel,
    startLevel,
    resetProgress,
    incrementAttempts,
    useHint,
  };
}
