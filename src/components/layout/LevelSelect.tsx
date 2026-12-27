import type { LevelId, LevelStatus } from '@/types';
import { LEVEL_CONFIGS } from '@/data/levels';
import { Card, Button } from '@/components/common';

interface LevelSelectProps {
  levelStatuses: Record<LevelId, LevelStatus>;
  freeExplore: boolean;
  onToggleFreeExplore: () => void;
  onSelectLevel: (levelId: LevelId) => void;
}

export function LevelSelect({ levelStatuses, freeExplore, onToggleFreeExplore, onSelectLevel }: LevelSelectProps) {
  const levels = Object.values(LEVEL_CONFIGS);
  const completedCount = levels.filter((lvl) => levelStatuses[lvl.id] === 'completed').length;
  const completionPct = Math.round((completedCount / levels.length) * 100);

  const getStatusIcon = (status: LevelStatus) => {
    switch (status) {
      case 'completed':
        return (
          <div className="w-8 h-8 rounded-full bg-accent-success/20 flex items-center justify-center">
            <svg
              className="w-5 h-5 text-accent-success"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
        );
      case 'in_progress':
        return (
          <div className="w-8 h-8 rounded-full bg-accent-warning/20 flex items-center justify-center">
            <div className="w-3 h-3 bg-accent-warning rounded-full animate-pulse" />
          </div>
        );
      case 'available':
        return (
          <div className="w-8 h-8 rounded-full bg-accent-primary/20 flex items-center justify-center">
            <svg
              className="w-5 h-5 text-accent-primary"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </div>
        );
      case 'locked':
        return (
          <div className="w-8 h-8 rounded-full bg-bg-secondary flex items-center justify-center">
            <svg
              className="w-5 h-5 text-text-secondary"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
              />
            </svg>
          </div>
        );
    }
  };

  const getStatusText = (status: LevelStatus) => {
    switch (status) {
      case 'completed':
        return 'Completed';
      case 'in_progress':
        return 'In Progress';
      case 'available':
        return 'Available';
      case 'locked':
        return 'Locked';
    }
  };

  return (
    <div className="min-h-screen bg-transparent">
      {/* Hero section */}
      <div className="max-w-[1380px] mx-auto px-[10px] md:px-5">
        <div className="bg-[linear-gradient(180deg,rgba(15,22,35,0.92),rgba(11,17,28,0.95))] border border-[#223047] border-t-2 border-t-[#38bdf8]/70 rounded-[14px] px-6 py-8 sm:py-10 text-center shadow-[0_18px_42px_rgba(0,0,0,0.35)]">
          <div className="max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-accent-primary/30 bg-accent-primary/10 text-accent-primary font-mono text-xs mb-4">
            USERLAND MEMORY EXPLOITATION LAB &bull; {completedCount}/{levels.length} CLEARED
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-text-primary font-mono mb-4">
            ASLR Bypass Simulator
          </h1>
          <p className="text-text-secondary text-base sm:text-lg max-w-2xl mx-auto">
            Learn memory exploitation techniques through interactive challenges.
            Master format string attacks, partial overwrites, heap spraying, and ROP chains
            in a safe, simulated environment.
          </p>
          <div className="mt-7 flex justify-center gap-3 flex-wrap">
            <div className="px-4 py-2 bg-accent-success/10 border border-accent-success/30 rounded-lg">
              <span className="text-accent-success text-xs sm:text-sm font-mono">100% Client-Side</span>
            </div>
            <div className="px-4 py-2 bg-accent-primary/10 border border-accent-primary/30 rounded-lg">
              <span className="text-accent-primary text-xs sm:text-sm font-mono">BigInt Address Space</span>
            </div>
            <div className="px-4 py-2 bg-accent-warning/10 border border-accent-warning/30 rounded-lg">
              <span className="text-accent-warning text-xs sm:text-sm font-mono">Strict CSP Sandbox</span>
            </div>
          </div>
          </div>
        </div>
      </div>

      {/* Level grid */}
      <div className="max-w-[1380px] mx-auto px-[10px] md:px-5 py-7">
        <div className="flex items-center justify-between gap-3 flex-wrap mb-8">
          <h2 className="text-2xl font-bold text-text-primary font-mono">
            Select a Level
          </h2>
          <button
            type="button"
            onClick={onToggleFreeExplore}
            className={`px-3 py-1.5 rounded-lg border text-xs font-mono transition-colors ${
              freeExplore
                ? 'border-accent-success/50 bg-accent-success/15 text-accent-success'
                : 'border-border-color bg-bg-secondary text-text-secondary hover:text-text-primary'
            }`}
          >
            {freeExplore ? 'Free Explore: ON (All Unlocked)' : 'Guided Mode (Sequential)'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {levels.map((level) => {
            const status = levelStatuses[level.id];
            const effectiveStatus: LevelStatus = freeExplore && status === 'locked' ? 'available' : status;
            const isPlayable = freeExplore || status !== 'locked';

            return (
              <Card
                key={level.id}
                className={`
                  transition-all duration-200 border-t-2
                  ${status === 'completed' ? 'border-t-accent-success' : isPlayable ? 'border-t-accent-primary/70' : 'border-t-border-color'}
                  ${isPlayable ? 'hover:border-accent-primary hover:shadow-lg hover:shadow-accent-primary/10 cursor-pointer' : 'opacity-60'}
                `}
                padding="none"
              >
                <div
                  onClick={() => isPlayable && onSelectLevel(level.id)}
                  className="p-6"
                >
                  {/* Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <span className="text-3xl font-bold text-text-secondary font-mono">
                        {level.id}
                      </span>
                      {getStatusIcon(effectiveStatus)}
                    </div>
                    <span
                      className={`
                        text-xs px-2 py-1 rounded
                        ${effectiveStatus === 'completed' ? 'bg-accent-success/20 text-accent-success' : ''}
                        ${effectiveStatus === 'in_progress' ? 'bg-accent-warning/20 text-accent-warning' : ''}
                        ${effectiveStatus === 'available' ? 'bg-accent-primary/20 text-accent-primary' : ''}
                        ${effectiveStatus === 'locked' ? 'bg-bg-secondary text-text-secondary' : ''}
                      `}
                    >
                      {freeExplore && status === 'locked' ? 'Open (Free Explore)' : getStatusText(effectiveStatus)}
                    </span>
                  </div>

                  {/* Title */}
                  <h3 className="text-lg font-bold text-text-primary mb-1">
                    {level.title}
                  </h3>
                  <p className="text-text-secondary text-sm mb-4">
                    {level.subtitle}
                  </p>

                  {/* Description preview */}
                  <p className="text-text-secondary text-sm line-clamp-3">
                    {level.description.split('\n')[0]}
                  </p>

                  {/* Action */}
                  {isPlayable && (
                    <Button
                      variant={status === 'completed' ? 'secondary' : 'primary'}
                      className="w-full mt-4"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectLevel(level.id);
                      }}
                    >
                      {status === 'completed' ? 'Replay' : status === 'in_progress' ? 'Continue' : 'Start'}
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>

        {/* Progress summary */}
        <div className="mt-12 p-6 bg-bg-card border border-border-color border-t-2 border-t-accent-primary/60 rounded-xl">
          <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
            <h3 className="text-lg font-bold text-text-primary font-mono">Your Progress</h3>
            <span className="text-xs font-mono text-accent-primary px-2.5 py-1 rounded-full bg-accent-primary/10 border border-accent-primary/30">
              {completedCount} / {levels.length} levels completed ({completionPct}%)
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-bg-secondary overflow-hidden mb-5 border border-border-color/60">
            <div
              className="h-full bg-gradient-to-r from-accent-primary to-accent-success transition-all duration-300"
              style={{ width: `${completionPct}%` }}
            />
          </div>
          <div className="grid grid-cols-5 gap-4">
            {levels.map((level) => {
              const status = levelStatuses[level.id];
              return (
                <div key={level.id} className="text-center">
                  <div
                    className={`
                      w-full aspect-square rounded-lg flex items-center justify-center text-2xl font-bold
                      ${status === 'completed' ? 'bg-accent-success/20 text-accent-success' : ''}
                      ${status === 'in_progress' ? 'bg-accent-warning/20 text-accent-warning' : ''}
                      ${status === 'available' ? 'bg-accent-primary/20 text-accent-primary' : ''}
                      ${status === 'locked' ? 'bg-bg-secondary text-text-secondary' : ''}
                    `}
                  >
                    {status === 'completed' ? '✓' : level.id}
                  </div>
                  <div className="text-xs text-text-secondary mt-2 truncate">
                    {level.title.split(' ')[0]}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Disclaimer */}
        <div className="mt-12 p-6 bg-accent-danger/5 border border-accent-danger/20 rounded-xl">
          <h3 className="text-lg font-bold text-accent-danger mb-2">
            Educational Purpose Only
          </h3>
          <p className="text-text-secondary text-sm">
            This simulator is designed to teach security professionals about memory
            exploitation techniques for defensive purposes. All simulations run entirely
            in your browser with no real code execution. Understanding these techniques
            helps you build more secure software and defend against attacks.
          </p>
        </div>
      </div>
    </div>
  );
}
