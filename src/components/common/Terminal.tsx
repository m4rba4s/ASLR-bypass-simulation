import { useState, useRef, useEffect, type KeyboardEvent } from 'react';
import type { TerminalLine } from '@/types';

interface TerminalProps {
  lines: TerminalLine[];
  onSubmit: (input: string) => void;
  prompt?: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  maxLines?: number;
}

const lineTypeClasses: Record<TerminalLine['type'], string> = {
  input: 'text-accent-primary',
  output: 'text-text-primary',
  error: 'text-accent-danger',
  success: 'text-accent-success',
  info: 'text-text-secondary',
};

export function Terminal({
  lines,
  onSubmit,
  prompt = '$',
  placeholder = 'Enter command...',
  disabled = false,
  className = '',
  maxLines = 100,
}: TerminalProps) {
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new lines are added
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [lines]);

  // Focus input on click
  const handleContainerClick = () => {
    inputRef.current?.focus();
  };

  const handleSubmit = () => {
    if (!input.trim() || disabled) return;

    // Add to history
    setHistory((prev) => [...prev.slice(-50), input]);
    setHistoryIndex(-1);

    onSubmit(input);
    setInput('');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    switch (e.key) {
      case 'Enter':
        handleSubmit();
        break;
      case 'ArrowUp':
        e.preventDefault();
        if (history.length > 0) {
          const newIndex =
            historyIndex === -1
              ? history.length - 1
              : Math.max(0, historyIndex - 1);
          setHistoryIndex(newIndex);
          setInput(history[newIndex]);
        }
        break;
      case 'ArrowDown':
        e.preventDefault();
        if (historyIndex !== -1) {
          const newIndex = historyIndex + 1;
          if (newIndex >= history.length) {
            setHistoryIndex(-1);
            setInput('');
          } else {
            setHistoryIndex(newIndex);
            setInput(history[newIndex]);
          }
        }
        break;
      case 'c':
        if (e.ctrlKey) {
          setInput('');
          setHistoryIndex(-1);
        }
        break;
    }
  };

  // Limit displayed lines
  const displayedLines = lines.slice(-maxLines);

  return (
    <div
      className={`
        bg-bg-primary border border-border-color rounded-lg
        font-mono text-sm
        ${className}
      `}
      onClick={handleContainerClick}
    >
      {/* Terminal header */}
      <div className="flex items-center gap-2 px-4 py-2 border-b border-border-color bg-bg-secondary/50">
        <div className="flex gap-1.5">
          <div className="w-3 h-3 rounded-full bg-accent-danger/80" />
          <div className="w-3 h-3 rounded-full bg-accent-warning/80" />
          <div className="w-3 h-3 rounded-full bg-accent-success/80" />
        </div>
        <span className="text-text-secondary text-xs ml-2">terminal</span>
      </div>

      {/* Terminal content */}
      <div
        ref={scrollRef}
        className="h-64 overflow-y-auto p-4 space-y-1"
        style={{ scrollBehavior: 'smooth' }}
      >
        {displayedLines.map((line) => (
          <div key={line.id} className={`${lineTypeClasses[line.type]} break-all`}>
            {line.type === 'input' && (
              <span className="text-accent-success mr-2">{prompt}</span>
            )}
            <span className="whitespace-pre-wrap">{line.content}</span>
          </div>
        ))}

        {/* Input line */}
        <div className="flex items-center">
          <span className="text-accent-success mr-2">{prompt}</span>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={disabled}
            className="
              flex-1 bg-transparent text-text-primary
              outline-none placeholder:text-text-secondary/50
              disabled:opacity-50 disabled:cursor-not-allowed
            "
            autoComplete="off"
            spellCheck={false}
          />
          <span className="animate-blink text-accent-primary">_</span>
        </div>
      </div>
    </div>
  );
}

/**
 * Helper to create terminal lines
 */
export function createTerminalLine(
  type: TerminalLine['type'],
  content: string
): TerminalLine {
  return {
    id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    type,
    content,
    timestamp: Date.now(),
  };
}
