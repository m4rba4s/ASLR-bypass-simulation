import { useState, useCallback } from 'react';
import type { LevelId } from '@/types';
import { Card, Button } from '@/components/common';
import { HeapVisualizer, HeapSprayControls } from '@/components/memory';
import { ASLRSimulator } from '@/simulation/aslr';
import { HeapSimulator } from '@/simulation/memory';
import { validateLevel4 } from '@/simulation/validation';
import { ASLR_PRESETS, LEVEL_CONFIGS } from '@/data/levels';
import { formatAddress } from '@/utils/address';

interface Level4HeapSprayProps {
  onComplete: (levelId: LevelId) => void;
  onBack: () => void;
}

interface JumpResult {
  address: bigint;
  success: boolean;
  attempt: number;
}

export function Level4HeapSpray({ onComplete, onBack }: Level4HeapSprayProps) {
  const config = LEVEL_CONFIGS[4];

  // Initialize simulators
  const [aslr] = useState(() => new ASLRSimulator(ASLR_PRESETS['linux-64']));
  const [heap] = useState(() => new HeapSimulator(aslr));

  // State
  const [sprayCount, setSprayCount] = useState(0);
  const [coverage, setCoverage] = useState(0);
  const [jumpResults, setJumpResults] = useState<JumpResult[]>([]);
  const [isComplete, setIsComplete] = useState(false);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [message, setMessage] = useState('');

  // Spray the heap
  const handleSpray = useCallback((units: number) => {
    const result = heap.spray(units);
    setSprayCount((s) => s + units);
    setCoverage(result.coverage);

    // Check if target reached
    const validation = validateLevel4(result.coverage);
    if (validation.isValid && !isComplete) {
      setIsComplete(true);
      setMessage(validation.message);
    }
  }, [heap, isComplete]);

  // Test random jump
  const handleTestJump = useCallback(() => {
    const result = heap.checkRandomJump();
    setJumpResults((prev) => [
      ...prev.slice(-19),
      {
        address: result.address,
        success: result.success,
        attempt: jumpResults.length + 1,
      },
    ]);
  }, [heap, jumpResults.length]);

  // Reset
  const handleReset = useCallback(() => {
    heap.reset();
    setSprayCount(0);
    setCoverage(0);
    setJumpResults([]);
    setIsComplete(false);
    setMessage('');
    setHintsUsed(0);
  }, [heap]);

  // Show hint
  const showHint = useCallback(() => {
    if (hintsUsed < config.hints.length) {
      setHintsUsed((h) => h + 1);
    }
  }, [hintsUsed, config.hints]);

  const stats = heap.getStats();
  const successRate = jumpResults.length > 0
    ? (jumpResults.filter((r) => r.success).length / jumpResults.length) * 100
    : 0;

  return (
    <div className="min-h-screen bg-transparent p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-text-primary font-mono">
            Level 4: {config.title}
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
        {/* Left: Heap visualization */}
        <div className="space-y-4">
          <HeapVisualizer
            blocks={heap.getBlocks()}
            totalSize={stats.totalSize}
            usedSize={stats.usedSize}
          />

          {/* Spray payload info */}
          <Card title="Payload Structure" padding="md">
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 bg-bg-secondary rounded-lg">
                <div className="w-4 h-4 rounded bg-accent-warning/60" />
                <div>
                  <div className="text-text-primary text-sm font-mono">NOP Sled</div>
                  <div className="text-text-secondary text-xs">
                    0x90 repeated - creates "landing zone"
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 bg-bg-secondary rounded-lg">
                <div className="w-4 h-4 rounded bg-accent-danger" />
                <div>
                  <div className="text-text-primary text-sm font-mono">Shellcode</div>
                  <div className="text-text-secondary text-xs">
                    Actual exploit payload at end of sled
                  </div>
                </div>
              </div>
              <div className="text-text-secondary text-xs mt-2">
                Each spray unit: 64KB of NOP sled + 256 bytes shellcode
              </div>
            </div>
          </Card>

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

        {/* Right: Controls and stats */}
        <div className="space-y-4">
          {/* Spray controls */}
          <HeapSprayControls
            coverage={coverage}
            sprayCount={sprayCount}
            onSpray={handleSpray}
            onReset={handleReset}
            disabled={isComplete}
          />

          {/* Jump test */}
          <Card title="Test Random Jump" padding="md">
            <div className="space-y-4">
              <p className="text-text-secondary text-sm">
                Simulate a jump to a random heap address to test if it lands in your payload.
              </p>

              <Button
                onClick={handleTestJump}
                disabled={coverage === 0}
                className="w-full"
              >
                Jump to Random Address
              </Button>

              {/* Success rate */}
              {jumpResults.length > 0 && (
                <div className="p-3 bg-bg-secondary rounded-lg">
                  <div className="flex justify-between mb-2">
                    <span className="text-text-secondary text-sm">Hit Rate</span>
                    <span
                      className="font-mono"
                      style={{
                        color:
                          successRate >= 90
                            ? '#22c55e'
                            : successRate >= 50
                            ? '#f59e0b'
                            : '#ef4444',
                      }}
                    >
                      {successRate.toFixed(1)}%
                    </span>
                  </div>
                  <div className="text-text-secondary text-xs">
                    {jumpResults.filter((r) => r.success).length} hits / {jumpResults.length} attempts
                  </div>
                </div>
              )}

              {/* Jump log */}
              <div className="max-h-40 overflow-y-auto space-y-1 font-mono text-xs">
                {jumpResults.slice().reverse().map((result) => (
                  <div
                    key={result.attempt}
                    className={`flex items-center gap-2 p-1.5 rounded ${
                      result.success
                        ? 'bg-accent-success/10 text-accent-success'
                        : 'bg-accent-danger/10 text-accent-danger'
                    }`}
                  >
                    <span>[{result.attempt}]</span>
                    <span>{formatAddress(result.address, 12)}</span>
                    <span className="ml-auto">
                      {result.success ? 'HIT!' : 'MISS'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          {/* Completion */}
          {isComplete && (
            <Card padding="md" glow>
              <div className="text-center space-y-4">
                <div className="text-accent-success text-lg font-medium">
                  {message}
                </div>
                <p className="text-text-secondary text-sm">
                  With {coverage.toFixed(1)}% heap coverage, random jumps to heap
                  will reliably land in your payload. The NOP sled ensures execution
                  slides into the shellcode.
                </p>
                <Button
                  variant="success"
                  className="w-full"
                  onClick={() => onComplete(4)}
                >
                  Continue to Level 5
                </Button>
              </div>
            </Card>
          )}

          {/* Memory stats */}
          <Card title="Memory Statistics" padding="md">
            <div className="grid grid-cols-2 gap-3 font-mono text-sm">
              <div>
                <div className="text-text-secondary text-xs">Total Heap</div>
                <div className="text-text-primary">1 GB</div>
              </div>
              <div>
                <div className="text-text-secondary text-xs">Spray Size</div>
                <div className="text-text-primary">
                  {(Number(stats.usedSize) / (1024 * 1024)).toFixed(1)} MB
                </div>
              </div>
              <div>
                <div className="text-text-secondary text-xs">Spray Units</div>
                <div className="text-text-primary">{sprayCount}</div>
              </div>
              <div>
                <div className="text-text-secondary text-xs">Block Count</div>
                <div className="text-text-primary">{stats.blockCount}</div>
              </div>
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
