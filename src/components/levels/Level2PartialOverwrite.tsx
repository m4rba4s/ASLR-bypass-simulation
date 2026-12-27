import { useState, useCallback, useMemo } from 'react';
import type { LevelId } from '@/types';
import { Card, Button, CompareAddresses } from '@/components/common';
import { ASLRSimulator } from '@/simulation/aslr';
import { validateLevel2 } from '@/simulation/validation';
import { ASLR_PRESETS, LEVEL_CONFIGS } from '@/data/levels';
import { formatAddress, littleEndianToBytes } from '@/utils/address';
import { parseByteSequence } from '@/utils/sanitize';

interface Level2PartialOverwriteProps {
  onComplete: (levelId: LevelId) => void;
  onBack: () => void;
}

export function Level2PartialOverwrite({ onComplete, onBack }: Level2PartialOverwriteProps) {
  const config = LEVEL_CONFIGS[2];

  // Initialize ASLR
  const [aslr] = useState(() => new ASLRSimulator(ASLR_PRESETS['linux-64']));

  // Generate addresses - return address and win function share upper bytes
  const addresses = useMemo(() => {
    const binaryBase = aslr.getBase('binary');
    // Return address: somewhere in main
    const returnAddr = binaryBase + 0x1234n;
    // Win function: same upper bytes, different lower bytes
    const winAddr = binaryBase + 0x1337n;

    return { returnAddr, winAddr, binaryBase };
  }, [aslr]);

  // State
  const [overwriteInput, setOverwriteInput] = useState('');
  const [currentRetAddr, setCurrentRetAddr] = useState(addresses.returnAddr);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'info' | 'error' | 'success'>('info');

  // Calculate which bytes differ
  const byteDiff = useMemo(() => {
    const origBytes = littleEndianToBytes(addresses.returnAddr, 8);
    const winBytes = littleEndianToBytes(addresses.winAddr, 8);

    const diffIndices: number[] = [];
    for (let i = 0; i < 8; i++) {
      if (origBytes[i] !== winBytes[i]) {
        diffIndices.push(i);
      }
    }

    return {
      origBytes,
      winBytes,
      diffIndices,
      bytesToChange: Math.max(...diffIndices) + 1,
    };
  }, [addresses]);

  // Handle overwrite attempt
  const handleOverwrite = useCallback(() => {
    const bytes = parseByteSequence(overwriteInput);

    if (bytes.length === 0) {
      setMessage('Enter bytes in format: \\x37\\x13 (little-endian)');
      setMessageType('error');
      return;
    }

    setAttempts((a) => a + 1);

    // Apply overwrite
    let newAddr = addresses.returnAddr;
    for (let i = 0; i < bytes.length; i++) {
      const mask = ~(0xffn << BigInt(i * 8));
      newAddr = (newAddr & mask) | (BigInt(bytes[i]) << BigInt(i * 8));
    }

    setCurrentRetAddr(newAddr);

    // Validate
    const validation = validateLevel2(
      addresses.returnAddr,
      addresses.winAddr,
      bytes
    );

    if (validation.isValid) {
      setIsComplete(true);
      setMessage(validation.message);
      setMessageType('success');
    } else {
      setMessage(validation.message + (validation.details ? '\n' + validation.details : ''));
      setMessageType('error');
    }
  }, [overwriteInput, addresses]);

  // Reset
  const handleReset = useCallback(() => {
    setCurrentRetAddr(addresses.returnAddr);
    setOverwriteInput('');
    setMessage('');
    setAttempts(0);
  }, [addresses]);

  // Show hint
  const showHint = useCallback(() => {
    if (hintsUsed < config.hints.length) {
      setMessage(`[Hint ${hintsUsed + 1}] ${config.hints[hintsUsed]}`);
      setMessageType('info');
      setHintsUsed((h) => h + 1);
    }
  }, [hintsUsed, config.hints]);

  return (
    <div className="min-h-screen bg-transparent p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-text-primary font-mono">
            Level 2: {config.title}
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
        {/* Left: Address visualization */}
        <div className="space-y-4">
          {/* Address breakdown */}
          <Card title="Return Address Analysis" padding="md">
            <div className="space-y-6">
              {/* Original return address */}
              <div>
                <div className="text-text-secondary text-sm mb-2">Original Return Address:</div>
                <div className="font-mono text-lg flex items-center gap-1">
                  <span className="text-text-secondary">0x</span>
                  {addresses.returnAddr.toString(16).padStart(12, '0').split('').map((char, i) => (
                    <span
                      key={i}
                      className={i >= 12 - byteDiff.bytesToChange * 2 ? 'text-accent-warning' : 'text-text-primary'}
                      title={i >= 12 - byteDiff.bytesToChange * 2 ? 'Can be overwritten' : 'ASLR protected'}
                    >
                      {char}
                    </span>
                  ))}
                </div>
                <div className="text-text-secondary text-xs mt-1">
                  Yellow = Lower bits (page-aligned, not randomized by ASLR)
                </div>
              </div>

              {/* Win function address */}
              <div>
                <div className="text-text-secondary text-sm mb-2">Target (win function):</div>
                <div className="font-mono text-lg text-accent-success">
                  {formatAddress(addresses.winAddr, 12)}
                </div>
              </div>

              {/* Byte-level comparison */}
              <div className="border-t border-border-color pt-4">
                <div className="text-text-secondary text-sm mb-3">Byte-Level View (Little-Endian):</div>
                <div className="grid grid-cols-8 gap-2 text-center font-mono text-sm">
                  {/* Headers */}
                  {[7, 6, 5, 4, 3, 2, 1, 0].map((i) => (
                    <div key={i} className="text-text-secondary text-xs">
                      byte {i}
                    </div>
                  ))}

                  {/* Original bytes */}
                  {[...byteDiff.origBytes].reverse().map((byte, i) => (
                    <div
                      key={`orig-${i}`}
                      className={`p-2 rounded ${
                        byteDiff.diffIndices.includes(7 - i)
                          ? 'bg-accent-warning/20 text-accent-warning'
                          : 'bg-bg-secondary text-text-primary'
                      }`}
                    >
                      {byte.toString(16).padStart(2, '0')}
                    </div>
                  ))}

                  {/* Target bytes */}
                  {[...byteDiff.winBytes].reverse().map((byte, i) => (
                    <div
                      key={`win-${i}`}
                      className={`p-2 rounded ${
                        byteDiff.diffIndices.includes(7 - i)
                          ? 'bg-accent-success/20 text-accent-success'
                          : 'bg-bg-secondary text-text-primary'
                      }`}
                    >
                      {byte.toString(16).padStart(2, '0')}
                    </div>
                  ))}
                </div>
                <div className="flex justify-between text-xs text-text-secondary mt-2">
                  <span>MSB (high address)</span>
                  <span>LSB (low address)</span>
                </div>
              </div>
            </div>
          </Card>

          {/* Current state */}
          <Card title="Current State" padding="md">
            <CompareAddresses
              original={addresses.returnAddr}
              modified={currentRetAddr}
            />

            {currentRetAddr === addresses.winAddr && (
              <div className="mt-4 p-3 bg-accent-success/10 border border-accent-success/30 rounded-lg">
                <span className="text-accent-success">
                  Return address now points to win()!
                </span>
              </div>
            )}
          </Card>
        </div>

        {/* Right: Input and info */}
        <div className="space-y-4">
          {/* Objective */}
          <Card title="Objective" padding="md">
            <p className="text-text-primary mb-4">{config.objective}</p>

            <div className="p-3 bg-bg-secondary rounded-lg mb-4">
              <div className="text-text-secondary text-sm mb-2">Bytes to overwrite:</div>
              <div className="text-accent-primary font-mono">
                {byteDiff.winBytes.slice(0, byteDiff.bytesToChange).map((b) =>
                  `\\x${b.toString(16).padStart(2, '0')}`
                ).join('')}
              </div>
              <div className="text-text-secondary text-xs mt-1">
                (This is in little-endian order - LSB first)
              </div>
            </div>

            {/* Input */}
            {!isComplete && (
              <div className="space-y-3">
                <div className="text-text-secondary text-sm">
                  Enter bytes to overwrite (e.g., \x37\x13):
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={overwriteInput}
                    onChange={(e) => setOverwriteInput(e.target.value)}
                    placeholder="\x37\x13"
                    className="
                      flex-1 px-3 py-2 bg-bg-secondary border border-border-color
                      rounded-lg text-text-primary font-mono
                      focus:outline-none focus:border-accent-primary
                    "
                  />
                  <Button onClick={handleOverwrite}>Overwrite</Button>
                </div>
              </div>
            )}

            {/* Message */}
            {message && (
              <div
                className={`mt-4 p-3 rounded-lg whitespace-pre-line ${
                  messageType === 'success'
                    ? 'bg-accent-success/10 border border-accent-success/30 text-accent-success'
                    : messageType === 'error'
                    ? 'bg-accent-danger/10 border border-accent-danger/30 text-accent-danger'
                    : 'bg-accent-primary/10 border border-accent-primary/30 text-accent-primary'
                }`}
              >
                {message}
              </div>
            )}

            {isComplete && (
              <Button
                variant="success"
                className="w-full mt-4"
                onClick={() => onComplete(2)}
              >
                Continue to Level 3
              </Button>
            )}
          </Card>

          {/* Explanation */}
          <Card title="Why This Works" padding="md">
            <div className="space-y-3 text-sm text-text-secondary">
              <p>
                ASLR randomizes memory addresses, but it operates at
                <span className="text-accent-primary"> page granularity (4KB = 0x1000)</span>.
              </p>
              <p>
                This means the lower 12 bits (3 hex digits) of any address have
                <span className="text-accent-warning"> ZERO entropy</span> (NOT randomized).
              </p>
              <p>
                A 1-byte overwrite stays fully inside the fixed page offset
                (deterministic). A 2-byte overwrite (16 bits = 4 hex digits) also
                modifies bits 12–15 — 4 randomized bits — giving a 1/16 (6.25%)
                chance without a leak unless that nibble is known or guessed.
              </p>
              <div className="p-3 bg-bg-secondary rounded-lg font-mono text-xs">
                Original: 0x5555 5555 <span className="text-accent-warning">1234</span><br />
                Target:   0x5555 5555 <span className="text-accent-success">1337</span><br />
                <br />
                Last 2 bytes = 12 fixed bits + 4 random bits (1/16 blind)
              </div>
            </div>
          </Card>

          {/* Stats */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-bg-card border border-border-color rounded-lg p-3 text-center">
              <div className="text-text-secondary text-xs">Attempts</div>
              <div className="text-text-primary font-mono text-lg">{attempts}</div>
            </div>
            <div className="bg-bg-card border border-border-color rounded-lg p-3 text-center">
              <div className="text-text-secondary text-xs">Hints Used</div>
              <div className="text-text-primary font-mono text-lg">
                {hintsUsed}/{config.hints.length}
              </div>
            </div>
          </div>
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
