import type { ReactNode } from 'react';
import type { LevelId } from '@/types';
import { Header } from './Header';

interface GameLayoutProps {
  children: ReactNode;
  currentLevel: LevelId | null;
  onHomeClick: () => void;
}

export function GameLayout({ children, currentLevel, onHomeClick }: GameLayoutProps) {
  return (
    <div className="min-h-screen bg-transparent">
      <Header currentLevel={currentLevel} onHomeClick={onHomeClick} />
      <main>{children}</main>
    </div>
  );
}
