import { lazy, Suspense, useState, useCallback } from 'react';
import type { LevelId } from '@/types';
import { useProgress } from '@/hooks';
import { GameLayout, LevelSelect } from '@/components/layout';

const Level1FormatString = lazy(() =>
  import('@/components/levels/Level1FormatString').then((m) => ({ default: m.Level1FormatString }))
);
const Level2PartialOverwrite = lazy(() =>
  import('@/components/levels/Level2PartialOverwrite').then((m) => ({ default: m.Level2PartialOverwrite }))
);
const Level3BruteForce = lazy(() =>
  import('@/components/levels/Level3BruteForce').then((m) => ({ default: m.Level3BruteForce }))
);
const Level4HeapSpray = lazy(() =>
  import('@/components/levels/Level4HeapSpray').then((m) => ({ default: m.Level4HeapSpray }))
);
const Level5RopChain = lazy(() =>
  import('@/components/levels/Level5RopChain').then((m) => ({ default: m.Level5RopChain }))
);

type View = 'menu' | 'level';

function App() {
  const [view, setView] = useState<View>('menu');
  const [selectedLevel, setSelectedLevel] = useState<LevelId | null>(null);
  const { getLevelStatuses, completeLevel, startLevel, freeExplore, toggleFreeExplore } = useProgress();

  // Handle level selection from menu
  const handleSelectLevel = useCallback(
    (levelId: LevelId) => {
      startLevel(levelId);
      setSelectedLevel(levelId);
      setView('level');
    },
    [startLevel]
  );

  // Handle level completion
  const handleCompleteLevel = useCallback(
    (levelId: LevelId) => {
      completeLevel(levelId);

      // Auto-advance to next level or return to menu
      if (levelId < 5) {
        const nextLevel = (levelId + 1) as LevelId;
        setSelectedLevel(nextLevel);
        startLevel(nextLevel);
      } else {
        // All levels complete, return to menu
        setView('menu');
        setSelectedLevel(null);
      }
    },
    [completeLevel, startLevel]
  );

  // Handle back to menu
  const handleBackToMenu = useCallback(() => {
    setView('menu');
    setSelectedLevel(null);
  }, []);

  // Render current level component
  const renderLevel = () => {
    if (!selectedLevel) return null;

    const props = {
      onComplete: handleCompleteLevel,
      onBack: handleBackToMenu,
    };

    switch (selectedLevel) {
      case 1:
        return <Level1FormatString {...props} />;
      case 2:
        return <Level2PartialOverwrite {...props} />;
      case 3:
        return <Level3BruteForce {...props} />;
      case 4:
        return <Level4HeapSpray {...props} />;
      case 5:
        return <Level5RopChain {...props} />;
      default:
        return null;
    }
  };

  return (
    <GameLayout currentLevel={selectedLevel} onHomeClick={handleBackToMenu}>
      {view === 'menu' ? (
        <LevelSelect
          levelStatuses={getLevelStatuses()}
          freeExplore={freeExplore}
          onToggleFreeExplore={toggleFreeExplore}
          onSelectLevel={handleSelectLevel}
        />
      ) : (
        <Suspense
          fallback={
            <div className="p-8 text-center font-mono text-sm text-text-secondary">
              Loading simulation module...
            </div>
          }
        >
          {renderLevel()}
        </Suspense>
      )}
    </GameLayout>
  );
}

export default App;
