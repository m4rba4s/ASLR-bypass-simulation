import type { LevelId } from '@/types';

interface HeaderProps {
  currentLevel: LevelId | null;
  onHomeClick: () => void;
}

export function Header({ currentLevel, onHomeClick }: HeaderProps) {
  return (
    <header className="bg-bg-secondary border-b border-border-color">
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
        {/* Logo and title */}
        <button
          onClick={onHomeClick}
          className="flex items-center gap-3 hover:opacity-80 transition-opacity"
        >
          <div className="w-8 h-8 rounded-lg bg-accent-primary/20 flex items-center justify-center">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-5 h-5 text-accent-primary"
            >
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <path d="M9 12l2 2 4-4" className="text-accent-success" />
            </svg>
          </div>
          <div>
            <h1 className="font-mono font-bold text-text-primary">ASLR Bypass Simulator</h1>
            <p className="text-xs text-text-secondary">Learn memory exploitation safely</p>
          </div>
        </button>

        {/* Current level indicator */}
        {currentLevel && (
          <div className="flex items-center gap-2">
            <span className="text-text-secondary text-sm">Level</span>
            <span className="bg-accent-primary/20 text-accent-primary px-3 py-1 rounded-lg font-mono font-medium">
              {currentLevel}/5
            </span>
          </div>
        )}

        {/* Links */}
        <div className="flex items-center gap-4">
          <a
            href="https://github.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-text-secondary hover:text-text-primary transition-colors text-sm"
          >
            GitHub
          </a>
          <button
            onClick={() => {}}
            className="text-text-secondary hover:text-text-primary transition-colors"
            title="Help"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-5 h-5"
            >
              <circle cx="12" cy="12" r="10" />
              <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
              <path d="M12 17h.01" />
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
}
