import { useState, useCallback, useEffect, useRef } from 'react';
import type { LevelId } from '@/types';
import { Card, Button } from '@/components/common';
import { MemoryLayoutDiagram } from '@/components/memory';
import { ASLRSimulator } from '@/simulation/aslr';
import { ASLR_PRESETS, LEVEL_CONFIGS } from '@/data/levels';
import { formatAddress } from '@/utils/address';

interface Level3BruteForceProps {
  onComplete: (levelId: LevelId) => void;
  onBack: () => void;
}

interface AttemptLog {
  attempt: number;
  guess: bigint;
  success: boolean;
}

export function Level3BruteForce({ onComplete, onBack }: Level3BruteForceProps) {
  const config = LEVEL_CONFIGS[3];

  // Initialize with 32-bit ASLR (low entropy)
  const [aslr] = useState(() => new ASLRSimulator(ASLR_PRESETS['linux-32']));

  // State
  const [attempts, setAttempts] = useState(0);
  const [logs, setLogs] = useState<AttemptLog[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [speed, setSpeed] = useState(50); // ms between attempts
  const [hintsUsed, setHintsUsed] = useState(0);

  const intervalRef = useRef<number | null>(null);
  const logContainerRef = useRef<HTMLDivElement>(null);

  // Calculate entropy and possible bases
  const entropy = aslr.getEntropyBits('libc');
  const possibleBases = 2 ** entropy;
  const expectedAttempts = Math.floor(possibleBases / 2);

  // Generate next guess
  const generateGuess = useCallback(() => {
    // Start from a base and increment
    const baseStart = 0xb7500000n;
    const pageSize = 0x1000n;
    const offset = BigInt(attempts) * pageSize;
    return baseStart + offset;
  }, [attempts]);

  // Single brute force attempt
  const doAttempt = useCallback(() => {
    const guess = generateGuess();
    const actualBase = aslr.getBase('libc');
    const success = guess === actualBase;

    setAttempts((a) => a + 1);
    setLogs((prev) => [
      ...prev.slice(-99), // Keep last 100 logs
      { attempt: attempts + 1, guess, success },
    ]);

    if (success) {
      setIsRunning(false);
      setIsComplete(true);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    return success;
  }, [generateGuess, aslr, attempts]);

  // Start brute force
  const startBruteForce = useCallback(() => {
    if (isComplete) return;
    setIsRunning(true);
  }, [isComplete]);

  // Stop brute force
  const stopBruteForce = useCallback(() => {
    setIsRunning(false);
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  // Single step
  const stepOnce = useCallback(() => {
    if (!isComplete) {
      doAttempt();
    }
  }, [doAttempt, isComplete]);

  // Handle running state
  useEffect(() => {
    if (isRunning && !isComplete) {
      intervalRef.current = window.setInterval(() => {
        doAttempt();
      }, speed);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isRunning, speed, doAttempt, isComplete]);

  // Auto-scroll logs
  useEffect(() => {
    if (logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs]);

  // Reset
  const handleReset = useCallback(() => {
    stopBruteForce();
    aslr.randomize();
    setAttempts(0);
    setLogs([]);
    setIsComplete(false);
    setHintsUsed(0);
  }, [aslr, stopBruteForce]);

  // Show hint
  const showHint = useCallback(() => {
    if (hintsUsed < config.hints.length) {
      setHintsUsed((h) => h + 1);
    }
  }, [hintsUsed, config.hints]);

  // Calculate probability of success
  const successProbability = Math.min((attempts / possibleBases) * 100, 100);

  return (
    <div className="min-h-screen bg-transparent p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-text-primary font-mono">
            Level 3: {config.title}
          </h1>
          <p className="text-text-secondary mt-1">{config.subtitle}</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="ghost" onClick={onBack}>Back</Button>
          <Button variant="secondary" onClick={handleReset}>Reset</Button>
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
        {/* Left: Stats and visualization */}
        <div className="space-y-4">
          {/* ASLR Info */}
          <Card title="32-bit ASLR Analysis" padding="md">
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className="bg-bg-secondary p-3 rounded-lg">
                <div className="text-text-secondary text-xs">Entropy Bits</div>
                <div className="text-accent-warning font-mono text-2xl">{entropy}</div>
              </div>
              <div className="bg-bg-secondary p-3 rounded-lg">
                <div className="text-text-secondary text-xs">Possible Bases</div>
                <div className="text-text-primary font-mono text-2xl">{possibleBases}</div>
              </div>
              <div className="bg-bg-secondary p-3 rounded-lg">
                <div className="text-text-secondary text-xs">Expected (50%)</div>
                <div className="text-text-primary font-mono text-2xl">{expectedAttempts}</div>
              </div>
              <div className="bg-bg-secondary p-3 rounded-lg">
                <div className="text-text-secondary text-xs">Your Attempts</div>
                <div className="text-accent-primary font-mono text-2xl">{attempts}</div>
              </div>
            </div>

            {/* Progress bar */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-text-secondary">Progress</span>
                <span className="text-text-primary font-mono">
                  {successProbability.toFixed(1)}%
                </span>
              </div>
              <div className="h-4 bg-bg-secondary rounded-full overflow-hidden">
                <div
                  className="h-full transition-all duration-100 bg-gradient-to-r from-accent-danger via-accent-warning to-accent-success"
                  style={{ width: `${successProbability}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-text-secondary">
                <span>0 attempts</span>
                <span>{possibleBases} (100%)</span>
              </div>
            </div>
          </Card>

          {/* Memory layout */}
          <MemoryLayoutDiagram is32Bit className="h-auto" />

          {/* Hints */}
          {hintsUsed > 0 && (
            <Card title="Hints" padding="md">
              <ul className="space-y-2">
                {config.hints.slice(0, hintsUsed).map((hint, i) => (
                  <li key={i} className="text-text-secondary text-sm">
                    <span className="text-accent-primary mr-2">{i + 1}.</span>
                    {hint}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>

        {/* Right: Controls and logs */}
        <div className="space-y-4">
          {/* Controls */}
          <Card title="Brute Force Controls" padding="md">
            <div className="space-y-4">
              {/* Speed control */}
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-text-secondary">Speed</span>
                  <span className="text-text-primary font-mono">{speed}ms / attempt</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="500"
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                  className="w-full"
                  disabled={isRunning}
                />
                <div className="flex justify-between text-xs text-text-secondary mt-1">
                  <span>Fast (10ms)</span>
                  <span>Slow (500ms)</span>
                </div>
              </div>

              {/* Control buttons */}
              <div className="grid grid-cols-3 gap-2">
                {!isRunning ? (
                  <Button
                    variant="success"
                    onClick={startBruteForce}
                    disabled={isComplete}
                    className="col-span-2"
                  >
                    Start Attack
                  </Button>
                ) : (
                  <Button
                    variant="danger"
                    onClick={stopBruteForce}
                    className="col-span-2"
                  >
                    Stop
                  </Button>
                )}
                <Button
                  variant="secondary"
                  onClick={stepOnce}
                  disabled={isRunning || isComplete}
                >
                  Step
                </Button>
              </div>

              {/* Success message */}
              {isComplete && (
                <div className="p-4 bg-accent-success/10 border border-accent-success/30 rounded-lg">
                  <div className="text-accent-success font-medium mb-2">
                    SUCCESS! ASLR Bypassed!
                  </div>
                  <div className="text-text-secondary text-sm">
                    Found libc base after {attempts} attempts.
                    <br />
                    Expected: ~{expectedAttempts} attempts (50% probability)
                  </div>
                </div>
              )}

              {isComplete && (
                <Button
                  variant="success"
                  className="w-full"
                  onClick={() => onComplete(3)}
                >
                  Continue to Level 4
                </Button>
              )}
            </div>
          </Card>

          {/* Attack logs */}
          <Card title="Attack Log" padding="none">
            <div
              ref={logContainerRef}
              className="h-72 overflow-y-auto font-mono text-xs p-3 space-y-0.5"
            >
              {logs.length === 0 && (
                <div className="text-text-secondary text-center py-8">
                  Click "Start Attack" to begin brute force
                </div>
              )}
              {logs.map((log) => (
                <div
                  key={log.attempt}
                  className={`flex items-center gap-2 p-1 rounded ${
                    log.success
                      ? 'bg-accent-success/20 text-accent-success'
                      : 'text-text-secondary hover:bg-bg-secondary/50'
                  }`}
                >
                  <span className="w-16 text-right">
                    [{log.attempt.toString().padStart(4, '0')}]
                  </span>
                  <span>{formatAddress(log.guess, 8)}</span>
                  <span className="ml-auto">
                    {log.success ? 'SUCCESS!' : 'CRASH'}
                  </span>
                </div>
              ))}
              {isRunning && (
                <div className="text-accent-primary animate-pulse">
                  Attacking...
                </div>
              )}
            </div>
          </Card>

          {/* Why this works */}
          <Card title="Why Brute Force Works" padding="md">
            <div className="text-text-secondary text-sm space-y-2">
              <p>
                On 32-bit Linux, libc ASLR typically has only{' '}
                <span className="text-accent-warning font-mono">8 bits</span> of entropy.
              </p>
              <p>
                This means there are only{' '}
                <span className="text-accent-primary font-mono">256</span> possible
                base addresses for libc.
              </p>
              <p>
                With a preserved layout across crashes (<code>fork()</code>),
                sequential guessing averages <span className="text-accent-primary font-mono">~128</span> attempts.
                On fresh ASLR restarts per crash, it averages{' '}
                <span className="text-accent-primary font-mono">256</span> attempts
                (50% cumulative chance at <span className="text-accent-primary font-mono">~177</span>).
              </p>
              <p className="text-accent-danger">
                This is why 64-bit systems (with 28+ bits of entropy) are
                strongly recommended for security.
              </p>
            </div>
          </Card>
        </div>
      </div>

      {/* Description */}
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
