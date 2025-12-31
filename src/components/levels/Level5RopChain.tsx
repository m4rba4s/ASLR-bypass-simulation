import { useState, useCallback, useMemo } from 'react';
import type { LevelId, TerminalLine } from '@/types';
import { Card, Button, Terminal, createTerminalLine, AddressDisplay } from '@/components/common';
import { ASLRSimulator } from '@/simulation/aslr';
import { GOTSimulator } from '@/simulation/memory';
import { ROPChainBuilder, LIBC_GADGETS } from '@/simulation/rop';
import { ASLR_PRESETS, LEVEL_CONFIGS, LIBC_OFFSETS } from '@/data/levels';
import { formatAddress } from '@/utils/address';

type Stage = 'leak' | 'calculate' | 'rop' | 'exploit';

interface Level5RopChainProps {
  onComplete: (levelId: LevelId) => void;
  onBack: () => void;
}

export function Level5RopChain({ onComplete, onBack }: Level5RopChainProps) {
  const config = LEVEL_CONFIGS[5];

  // Initialize simulators
  const [aslr] = useState(() => new ASLRSimulator(ASLR_PRESETS['linux-64']));
  const [got] = useState(() => new GOTSimulator(aslr));

  // State
  const [stage, setStage] = useState<Stage>('leak');
  const [leakedAddress, setLeakedAddress] = useState<bigint | null>(null);
  const [calculatedBase, setCalculatedBase] = useState<bigint | null>(null);
  const [ropBuilder, setRopBuilder] = useState<ROPChainBuilder | null>(null);
  const [ropInput, setRopInput] = useState('');
  const [terminalLines, setTerminalLines] = useState<TerminalLine[]>([
    createTerminalLine('info', '=== GOT/PLT Leak + ROP Chain ==='),
    createTerminalLine('info', 'Stage 1: Leak a GOT entry to get a libc address'),
    createTerminalLine('output', ''),
  ]);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [baseInput, setBaseInput] = useState('');

  // Get actual libc base for verification
  const actualLibcBase = aslr.getBase('libc');

  // GOT entries for display
  const gotEntries = useMemo(() => {
    return [
      { name: 'puts', address: got.getEntry('puts')!, offset: LIBC_OFFSETS.puts },
      { name: 'printf', address: got.getEntry('printf')!, offset: LIBC_OFFSETS.printf },
      { name: 'system', address: got.getEntry('system')!, offset: LIBC_OFFSETS.system },
    ];
  }, [got]);

  // Handle GOT leak
  const handleLeakGOT = useCallback((funcName: string) => {
    const address = got.getEntry(funcName);
    if (address) {
      setLeakedAddress(address);
      setTerminalLines((prev) => [
        ...prev,
        createTerminalLine('input', `read_got("${funcName}")`),
        createTerminalLine('success', `[+] Leaked ${funcName}@GOT: ${formatAddress(address)}`),
        createTerminalLine('info', ''),
        createTerminalLine('info', 'Now calculate libc base: base = leaked_address - function_offset'),
      ]);
      setStage('calculate');
    }
  }, [got]);

  // Handle base calculation
  const handleCalculateBase = useCallback(() => {
    if (!leakedAddress) return;

    try {
      const inputBase = BigInt(baseInput);
      const isCorrect = inputBase === actualLibcBase;

      if (isCorrect) {
        setCalculatedBase(inputBase);
        const builder = new ROPChainBuilder(inputBase);
        setRopBuilder(builder);

        setTerminalLines((prev) => [
          ...prev,
          createTerminalLine('input', `libc_base = ${formatAddress(inputBase)}`),
          createTerminalLine('success', '[+] Correct! libc base calculated.'),
          createTerminalLine('info', ''),
          createTerminalLine('info', 'Stage 3: Build ROP chain to call system("/bin/sh")'),
          createTerminalLine('info', 'Available gadgets:'),
          ...Object.entries(LIBC_GADGETS).map(([name, info]) =>
            createTerminalLine('info', `  ${info.instructions} @ base + 0x${info.offset.toString(16)}`)
          ),
          createTerminalLine('info', `  system() @ base + 0x${LIBC_OFFSETS.system.toString(16)}`),
          createTerminalLine('info', `  "/bin/sh" @ base + 0x${LIBC_OFFSETS.binsh.toString(16)}`),
        ]);
        setStage('rop');
      } else {
        setTerminalLines((prev) => [
          ...prev,
          createTerminalLine('error', `[-] Wrong base address: ${formatAddress(inputBase)}`),
          createTerminalLine('info', `Hint: libc_base = leaked_address - puts_offset`),
          createTerminalLine('info', `      puts_offset = 0x${LIBC_OFFSETS.puts.toString(16)}`),
        ]);
      }
    } catch {
      setTerminalLines((prev) => [
        ...prev,
        createTerminalLine('error', '[-] Invalid address format. Use 0x...'),
      ]);
    }
  }, [baseInput, leakedAddress, actualLibcBase]);

  // Handle ROP chain submission
  const handleSubmitROP = useCallback(() => {
    if (!ropBuilder) return;

    const parseResult = ropBuilder.parseChainInput(ropInput);
    if (!parseResult.success) {
      setTerminalLines((prev) => [
        ...prev,
        createTerminalLine('error', `[-] ${parseResult.error}`),
      ]);
      return;
    }

    const validation = ropBuilder.validateSystemBinSh();

    if (validation.isValid) {
      setTerminalLines((prev) => [
        ...prev,
        createTerminalLine('input', 'submit_rop_chain()'),
        createTerminalLine('success', ''),
        createTerminalLine('success', '=== ROP CHAIN VALID ==='),
        createTerminalLine('success', validation.message),
        createTerminalLine('info', ''),
        createTerminalLine('info', validation.details || ''),
      ]);
      setStage('exploit');
    } else {
      setTerminalLines((prev) => [
        ...prev,
        createTerminalLine('error', `[-] ${validation.message}`),
        createTerminalLine('info', validation.details || ''),
      ]);
    }
  }, [ropBuilder, ropInput]);

  // Handle final exploit
  const handleExploit = useCallback(() => {
    setIsComplete(true);
    setTerminalLines((prev) => [
      ...prev,
      createTerminalLine('input', 'trigger_exploit()'),
      createTerminalLine('success', ''),
      createTerminalLine('success', '====================================='),
      createTerminalLine('success', '   SHELL OBTAINED! EXPLOIT SUCCESS!'),
      createTerminalLine('success', '====================================='),
      createTerminalLine('output', '$ whoami'),
      createTerminalLine('output', 'root'),
      createTerminalLine('output', '$ id'),
      createTerminalLine('output', 'uid=0(root) gid=0(root) groups=0(root)'),
      createTerminalLine('info', ''),
      createTerminalLine('info', 'Congratulations! You have completed all levels.'),
      createTerminalLine('info', 'You now understand key ASLR bypass techniques:'),
      createTerminalLine('info', '  1. Format string info leaks'),
      createTerminalLine('info', '  2. Partial overwrites'),
      createTerminalLine('info', '  3. Brute force (32-bit)'),
      createTerminalLine('info', '  4. Heap spraying'),
      createTerminalLine('info', '  5. GOT leaks + ROP chains'),
    ]);
  }, []);

  // Reset
  const handleReset = useCallback(() => {
    got.reset();
    setStage('leak');
    setLeakedAddress(null);
    setCalculatedBase(null);
    setRopBuilder(null);
    setRopInput('');
    setBaseInput('');
    setIsComplete(false);
    setHintsUsed(0);
    setTerminalLines([
      createTerminalLine('info', '=== Level Reset ==='),
      createTerminalLine('info', 'Stage 1: Leak a GOT entry to get a libc address'),
      createTerminalLine('output', ''),
    ]);
  }, [got]);

  // Show hint
  const showHint = useCallback(() => {
    if (hintsUsed < config.hints.length) {
      setTerminalLines((prev) => [
        ...prev,
        createTerminalLine('info', `[Hint] ${config.hints[hintsUsed]}`),
      ]);
      setHintsUsed((h) => h + 1);
    }
  }, [hintsUsed, config.hints]);

  const stageNames: Record<Stage, string> = {
    leak: '1. Leak GOT',
    calculate: '2. Calculate Base',
    rop: '3. Build ROP',
    exploit: '4. Exploit!',
  };

  return (
    <div className="min-h-screen bg-bg-primary p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-text-primary font-mono">
            Level 5: {config.title}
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

      {/* Stage indicator */}
      <div className="flex items-center gap-2 mb-6">
        {(['leak', 'calculate', 'rop', 'exploit'] as Stage[]).map((s, i) => (
          <div key={s} className="flex items-center">
            <div
              className={`
                px-3 py-1.5 rounded-lg font-mono text-sm
                ${stage === s
                  ? 'bg-accent-primary text-white'
                  : s < stage || isComplete
                  ? 'bg-accent-success/20 text-accent-success'
                  : 'bg-bg-secondary text-text-secondary'
                }
              `}
            >
              {stageNames[s]}
            </div>
            {i < 3 && (
              <div
                className={`w-8 h-0.5 mx-1 ${
                  s < stage || isComplete ? 'bg-accent-success' : 'bg-border-color'
                }`}
              />
            )}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Stage-specific controls */}
        <div className="space-y-4">
          {/* Stage 1: Leak GOT */}
          {stage === 'leak' && (
            <Card title="Stage 1: Leak GOT Entry" padding="md">
              <p className="text-text-secondary mb-4">
                Use an arbitrary read primitive to leak the address stored in the GOT.
                This reveals the runtime address of a libc function.
              </p>
              <div className="space-y-2">
                {gotEntries.map((entry) => (
                  <button
                    key={entry.name}
                    onClick={() => handleLeakGOT(entry.name)}
                    className="
                      w-full flex items-center justify-between p-3
                      bg-bg-secondary rounded-lg hover:bg-bg-card
                      transition-colors text-left
                    "
                  >
                    <span className="font-mono text-accent-primary">
                      {entry.name}@GOT
                    </span>
                    <span className="text-text-secondary text-sm">
                      Click to leak
                    </span>
                  </button>
                ))}
              </div>
            </Card>
          )}

          {/* Stage 2: Calculate base */}
          {stage === 'calculate' && (
            <Card title="Stage 2: Calculate libc Base" padding="md">
              <div className="space-y-4">
                <div className="p-3 bg-bg-secondary rounded-lg">
                  <div className="text-text-secondary text-sm mb-1">Leaked Address:</div>
                  <AddressDisplay
                    address={leakedAddress!}
                    region="libc"
                    size="lg"
                  />
                </div>

                <div className="p-3 bg-bg-secondary rounded-lg">
                  <div className="text-text-secondary text-sm mb-1">Known Offset (puts):</div>
                  <div className="text-accent-primary font-mono text-lg">
                    0x{LIBC_OFFSETS.puts.toString(16)}
                  </div>
                </div>

                <div className="text-text-secondary text-sm">
                  Formula: libc_base = leaked_address - offset
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={baseInput}
                    onChange={(e) => setBaseInput(e.target.value)}
                    placeholder="0x7f..."
                    className="
                      flex-1 px-3 py-2 bg-bg-secondary border border-border-color
                      rounded-lg text-text-primary font-mono
                      focus:outline-none focus:border-accent-primary
                    "
                  />
                  <Button onClick={handleCalculateBase}>Calculate</Button>
                </div>
              </div>
            </Card>
          )}

          {/* Stage 3: Build ROP */}
          {stage === 'rop' && ropBuilder && (
            <Card title="Stage 3: Build ROP Chain" padding="md">
              <div className="space-y-4">
                <div className="text-text-secondary text-sm">
                  Build a ROP chain to call system("/bin/sh").
                  Enter one gadget/value per line.
                </div>

                {/* Available gadgets */}
                <div className="p-3 bg-bg-secondary rounded-lg space-y-1 font-mono text-xs">
                  <div className="text-text-secondary mb-2">Available:</div>
                  {ropBuilder.getAvailableGadgets().map((g, i) => (
                    <div key={i} className="flex justify-between">
                      <span className="text-accent-primary">{g.instructions}</span>
                      <span className="text-text-secondary">{formatAddress(g.address)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between mt-2 pt-2 border-t border-border-color">
                    <span className="text-accent-success">system()</span>
                    <span className="text-text-secondary">
                      {formatAddress(ropBuilder.getFunctionAddress('system'))}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-accent-warning">"/bin/sh"</span>
                    <span className="text-text-secondary">
                      {formatAddress(ropBuilder.getBinShAddress())}
                    </span>
                  </div>
                </div>

                {/* ROP chain input */}
                <textarea
                  value={ropInput}
                  onChange={(e) => setRopInput(e.target.value)}
                  placeholder={`pop rdi; ret\n/bin/sh\nsystem`}
                  rows={6}
                  className="
                    w-full px-3 py-2 bg-bg-secondary border border-border-color
                    rounded-lg text-text-primary font-mono text-sm
                    focus:outline-none focus:border-accent-primary resize-none
                  "
                />

                <Button onClick={handleSubmitROP} className="w-full">
                  Submit ROP Chain
                </Button>
              </div>
            </Card>
          )}

          {/* Stage 4: Exploit */}
          {stage === 'exploit' && !isComplete && (
            <Card title="Stage 4: Trigger Exploit" padding="md" glow>
              <div className="text-center space-y-4">
                <p className="text-text-secondary">
                  Your ROP chain is ready. Trigger the vulnerability to hijack
                  control flow and execute your chain.
                </p>
                <Button variant="danger" onClick={handleExploit} size="lg">
                  TRIGGER EXPLOIT
                </Button>
              </div>
            </Card>
          )}

          {/* Completion */}
          {isComplete && (
            <Card padding="md" glow>
              <div className="text-center space-y-4">
                <div className="text-6xl">🎉</div>
                <div className="text-accent-success text-xl font-bold">
                  ALL LEVELS COMPLETE!
                </div>
                <p className="text-text-secondary">
                  You've mastered the fundamental ASLR bypass techniques.
                  Use this knowledge to build better defenses!
                </p>
                <Button
                  variant="success"
                  onClick={() => onComplete(5)}
                  size="lg"
                  className="w-full"
                >
                  Finish
                </Button>
              </div>
            </Card>
          )}

          {/* libc info */}
          <Card title="libc Information" padding="md">
            <div className="space-y-2 font-mono text-sm">
              <div className="flex justify-between">
                <span className="text-text-secondary">puts offset:</span>
                <span className="text-text-primary">0x{LIBC_OFFSETS.puts.toString(16)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">system offset:</span>
                <span className="text-text-primary">0x{LIBC_OFFSETS.system.toString(16)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">/bin/sh offset:</span>
                <span className="text-text-primary">0x{LIBC_OFFSETS.binsh.toString(16)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">pop rdi; ret:</span>
                <span className="text-text-primary">0x{LIBC_OFFSETS.popRdiRet.toString(16)}</span>
              </div>
            </div>
          </Card>
        </div>

        {/* Right: Terminal */}
        <div className="space-y-4">
          <Terminal
            lines={terminalLines}
            onSubmit={() => {}}
            prompt="exploit>"
            placeholder="Watch output here..."
            disabled
            className="h-[600px]"
          />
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
