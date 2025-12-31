import { useState, useCallback, useMemo } from 'react';
import type { TerminalLine, LevelId } from '@/types';
import { Card, Button, Terminal, createTerminalLine, AddressDisplay } from '@/components/common';
import { StackVisualizer } from '@/components/memory';
import { ASLRSimulator } from '@/simulation/aslr';
import { StackSimulator } from '@/simulation/memory';
import { parseFormatString, analyzeLeaks } from '@/simulation/formatString';
import { validateLevel1 } from '@/simulation/validation';
import { ASLR_PRESETS, LEVEL_CONFIGS, LIBC_OFFSETS } from '@/data/levels';
import { formatAddress } from '@/utils/address';

interface Level1FormatStringProps {
  onComplete: (levelId: LevelId) => void;
  onBack: () => void;
}

export function Level1FormatString({ onComplete, onBack }: Level1FormatStringProps) {
  const config = LEVEL_CONFIGS[1];

  // Initialize simulators
  const [aslr] = useState(() => new ASLRSimulator(ASLR_PRESETS['linux-64']));
  const [stack] = useState(() => new StackSimulator(aslr));

  // State
  const [terminalLines, setTerminalLines] = useState<TerminalLine[]>([
    createTerminalLine('info', '=== Format String Vulnerability ==='),
    createTerminalLine('info', 'The program uses printf(user_input) without format specifier.'),
    createTerminalLine('info', 'Try using format specifiers like %p, %x, %s to leak stack values.'),
    createTerminalLine('output', ''),
  ]);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [leakedLibcAddr, setLeakedLibcAddr] = useState<bigint | null>(null);
  const [answerInput, setAnswerInput] = useState('');
  const [isComplete, setIsComplete] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [highlightedStackIndex, setHighlightedStackIndex] = useState<number | undefined>();

  // Get stack entries
  const stackEntries = stack.getEntries();

  // Find libc entries for hints
  const libcEntries = useMemo(() => {
    return stackEntries
      .map((e, i) => ({ ...e, index: i }))
      .filter((e) => e.pointsTo === 'libc' && !e.isHidden);
  }, [stackEntries]);

  // Handle terminal input
  const handleTerminalSubmit = useCallback((input: string) => {
    setAttempts((a) => a + 1);

    // Add input to terminal
    setTerminalLines((prev) => [...prev, createTerminalLine('input', input)]);

    // Process format string
    const result = parseFormatString(input, stack);

    // Add output
    setTerminalLines((prev) => [
      ...prev,
      createTerminalLine('output', `> ${result.output}`),
    ]);

    // Analyze leaks
    if (result.leakedValues.length > 0) {
      const analysis = analyzeLeaks(result.leakedValues);

      // Find libc leaks
      const libcLeak = analysis.find((a) => a.region === 'libc');
      if (libcLeak) {
        setLeakedLibcAddr(libcLeak.value);
        setHighlightedStackIndex(libcLeak.index);

        setTerminalLines((prev) => [
          ...prev,
          createTerminalLine('success', `[!] Interesting: Leaked address at index ${libcLeak.index}`),
          createTerminalLine('info', `    ${libcLeak.significance}`),
        ]);
      }

      // Show what was leaked
      analysis.forEach((leak) => {
        if (leak.region !== 'libc') {
          setTerminalLines((prev) => [
            ...prev,
            createTerminalLine('info', `[*] Index ${leak.index}: ${leak.region} address`),
          ]);
        }
      });
    }
  }, [stack]);

  // Handle answer submission
  const handleAnswerSubmit = useCallback(() => {
    if (!leakedLibcAddr) {
      setTerminalLines((prev) => [
        ...prev,
        createTerminalLine('error', '[!] First leak a libc address using format strings!'),
      ]);
      return;
    }

    const validation = validateLevel1(aslr, leakedLibcAddr, answerInput);

    if (validation.isValid) {
      setIsComplete(true);
      setTerminalLines((prev) => [
        ...prev,
        createTerminalLine('success', ''),
        createTerminalLine('success', '=== LEVEL COMPLETE ==='),
        createTerminalLine('success', validation.message),
        createTerminalLine('info', validation.details || ''),
      ]);
    } else {
      setTerminalLines((prev) => [
        ...prev,
        createTerminalLine('error', validation.message),
        createTerminalLine('info', validation.details || ''),
      ]);
    }
  }, [aslr, leakedLibcAddr, answerInput]);

  // Show hint
  const showHint = useCallback(() => {
    if (hintsUsed < config.hints.length) {
      setTerminalLines((prev) => [
        ...prev,
        createTerminalLine('info', `[Hint ${hintsUsed + 1}] ${config.hints[hintsUsed]}`),
      ]);
      setHintsUsed((h) => h + 1);
    }
  }, [hintsUsed, config.hints]);

  // Reset level
  const handleReset = useCallback(() => {
    stack.reset();
    setTerminalLines([
      createTerminalLine('info', '=== Level Reset ==='),
      createTerminalLine('info', 'Stack has been re-randomized.'),
      createTerminalLine('output', ''),
    ]);
    setLeakedLibcAddr(null);
    setAnswerInput('');
    setIsComplete(false);
    setAttempts(0);
    setHighlightedStackIndex(undefined);
    setHintsUsed(0);
  }, [stack]);

  return (
    <div className="min-h-screen bg-bg-primary p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-text-primary font-mono">
            Level 1: {config.title}
          </h1>
          <p className="text-text-secondary mt-1">{config.subtitle}</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="ghost" onClick={onBack}>
            Back
          </Button>
          <Button variant="secondary" onClick={handleReset}>
            Reset
          </Button>
          {!isComplete && (
            <Button
              variant="ghost"
              onClick={showHint}
              disabled={hintsUsed >= config.hints.length}
            >
              Hint ({config.hints.length - hintsUsed} left)
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left column: Memory visualization */}
        <div className="space-y-4">
          <StackVisualizer
            entries={stackEntries}
            highlightedIndex={highlightedStackIndex}
            onEntryClick={(index) => setHighlightedStackIndex(index)}
          />

          {/* Objective panel */}
          <Card title="Objective" padding="md">
            <p className="text-text-primary mb-4">{config.objective}</p>

            {leakedLibcAddr && (
              <div className="p-3 bg-bg-secondary rounded-lg mb-4">
                <div className="text-text-secondary text-sm mb-1">Leaked libc address:</div>
                <AddressDisplay
                  address={leakedLibcAddr}
                  region="libc"
                  size="lg"
                  entropyBits={28}
                />
                <div className="text-text-secondary text-xs mt-2">
                  Known offset for this leak: ~0x{(leakedLibcAddr - aslr.getBase('libc')).toString(16)}
                </div>
              </div>
            )}

            {/* Answer input */}
            {leakedLibcAddr && !isComplete && (
              <div className="space-y-3">
                <div className="text-text-secondary text-sm">
                  Calculate libc base address (leaked_addr - offset):
                </div>
                <div className="text-text-secondary text-xs">
                  Hint: Common libc offsets - puts: 0x{LIBC_OFFSETS.puts.toString(16)},
                  __libc_start_main+243: ~0x24083
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={answerInput}
                    onChange={(e) => setAnswerInput(e.target.value)}
                    placeholder="0x7f..."
                    className="
                      flex-1 px-3 py-2 bg-bg-secondary border border-border-color
                      rounded-lg text-text-primary font-mono
                      focus:outline-none focus:border-accent-primary
                    "
                  />
                  <Button onClick={handleAnswerSubmit}>Check</Button>
                </div>
              </div>
            )}

            {isComplete && (
              <Button
                variant="success"
                className="w-full"
                onClick={() => onComplete(1)}
              >
                Continue to Level 2
              </Button>
            )}
          </Card>
        </div>

        {/* Right column: Terminal and info */}
        <div className="space-y-4">
          <Terminal
            lines={terminalLines}
            onSubmit={handleTerminalSubmit}
            prompt="./vulnerable"
            placeholder="Enter format string (e.g., %p or %p.%p.%p)"
            className="h-96"
          />

          {/* Info panel */}
          <Card title="Format String Reference" padding="md">
            <div className="space-y-2 text-sm font-mono">
              <div className="flex justify-between">
                <span className="text-accent-primary">%p</span>
                <span className="text-text-secondary">Print pointer (full address)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-accent-primary">%x</span>
                <span className="text-text-secondary">Print hex (32-bit)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-accent-primary">%lx</span>
                <span className="text-text-secondary">Print hex (64-bit)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-accent-primary">%N$p</span>
                <span className="text-text-secondary">Print Nth stack value</span>
              </div>
              <div className="text-text-secondary mt-3 text-xs">
                Example: %6$p prints the 6th stack value directly
              </div>
            </div>
          </Card>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-bg-card border border-border-color rounded-lg p-3 text-center">
              <div className="text-text-secondary text-xs">Attempts</div>
              <div className="text-text-primary font-mono text-lg">{attempts}</div>
            </div>
            <div className="bg-bg-card border border-border-color rounded-lg p-3 text-center">
              <div className="text-text-secondary text-xs">Hints Used</div>
              <div className="text-text-primary font-mono text-lg">{hintsUsed}/{config.hints.length}</div>
            </div>
            <div className="bg-bg-card border border-border-color rounded-lg p-3 text-center">
              <div className="text-text-secondary text-xs">libc Leaked</div>
              <div className={`font-mono text-lg ${libcEntries.length > 0 ? 'text-accent-success' : 'text-text-secondary'}`}>
                {libcEntries.length > 0 ? 'Yes' : 'No'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Description panel */}
      <Card title="About This Technique" className="mt-6">
        <p className="text-text-secondary whitespace-pre-line">{config.description}</p>

        {config.realWorldExamples.length > 0 && (
          <div className="mt-4 pt-4 border-t border-border-color">
            <h4 className="text-text-primary font-medium mb-2">Real-World Examples:</h4>
            <ul className="list-disc list-inside text-text-secondary text-sm space-y-1">
              {config.realWorldExamples.map((example, i) => (
                <li key={i}>{example}</li>
              ))}
            </ul>
          </div>
        )}
      </Card>
    </div>
  );
}
