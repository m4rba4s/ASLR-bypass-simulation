import { useState, useEffect } from 'react';
import type { LevelId } from '@/types';

interface HeaderProps {
  currentLevel: LevelId | null;
  onHomeClick: () => void;
}

export function Header({ currentLevel, onHomeClick }: HeaderProps) {
  const [showHelp, setShowHelp] = useState(false);
  const isSuite = import.meta.env.BASE_URL.startsWith('/labs/');
  const portalUrl = isSuite ? '/' : 'https://low-level-labs.org/';
  const kaslrUrl = isSuite ? '/labs/kaslr/' : 'https://low-level-labs.org/labs/kaslr/';
  const ebpfUrl = isSuite ? '/labs/ebpf/' : 'https://low-level-labs.org/labs/ebpf/';
  const fwlabUrl = isSuite ? '/labs/fwlab/' : 'https://low-level-labs.org/labs/fwlab/';
  const uarchUrl = isSuite ? '/labs/uarch/' : 'https://low-level-labs.org/labs/uarch/';
  const researchUrl = isSuite ? '/research/' : 'https://low-level-labs.org/research/';
  const writeupUrl = isSuite ? '/writeups/tls-serverhello/' : 'https://low-level-labs.org/writeups/tls-serverhello/';
  const contactUrl = `${portalUrl}#contact`;

  useEffect(() => {
    if (!showHelp) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowHelp(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showHelp]);

  return (
    <>
      <div className="max-w-[1380px] w-full mx-auto px-[10px] pt-[10px] md:px-5 md:pt-[18px]">
        <div className="bg-[rgba(9,14,24,0.92)] border border-[#1a2538] rounded-[10px] px-[10px] py-[7px] md:px-[14px] md:py-[6px] mb-[10px] flex items-center justify-between flex-wrap gap-[6px] md:gap-2 font-mono text-[0.71rem] text-[#8fa3bc]">
          <a
            href={portalUrl}
            className="flex flex-col leading-[1.15] text-inherit hover:opacity-85 transition-opacity"
            title="Return to Low-Level Labs Home"
          >
            <span>LOW-LEVEL-LABS.ORG</span>
            <span className="text-[0.58rem] tracking-[0.08em] text-[rgba(143,163,188,0.62)] mt-[2px]">
              6D 65 6C 74 69 6E 67 5F 72 65 61 6C 69 74 79
            </span>
          </a>
          <nav
            className="flex items-center gap-[6px] flex-nowrap md:flex-wrap w-full md:w-auto max-w-full overflow-x-auto md:overflow-visible pb-[2px] md:pb-0"
            aria-label="Low-Level Labs Suite"
          >
            <a
              href={portalUrl}
              className="px-[9px] py-[3px] rounded-full border border-transparent hover:border-[#223047] hover:bg-white/[0.03] hover:text-[#eef4fb] transition-all shrink-0 whitespace-nowrap"
            >
              Audit Engine
            </a>
            <span
              className="px-[9px] py-[3px] rounded-full border border-[rgba(56,189,248,0.5)] bg-[rgba(56,189,248,0.14)] text-[#e0f2fe] font-bold shrink-0 whitespace-nowrap"
              aria-current="page"
            >
              &bull; ASLR Lab
            </span>
            <a
              href={kaslrUrl}
              className="px-[9px] py-[3px] rounded-full border border-transparent hover:border-[#223047] hover:bg-white/[0.03] hover:text-[#eef4fb] transition-all shrink-0 whitespace-nowrap"
            >
              KASLR Lab
            </a>
            <a
              href={ebpfUrl}
              className="px-[9px] py-[3px] rounded-full border border-transparent hover:border-[#223047] hover:bg-white/[0.03] hover:text-[#eef4fb] transition-all shrink-0 whitespace-nowrap"
            >
              eBPF &amp; XDP Lab
            </a>
            <a
              href={fwlabUrl}
              className="px-[9px] py-[3px] rounded-full border border-transparent hover:border-[#223047] hover:bg-white/[0.03] hover:text-[#eef4fb] transition-all shrink-0 whitespace-nowrap"
            >
              Firmware Lab
            </a>
            <a
              href={uarchUrl}
              className="px-[9px] py-[3px] rounded-full border border-transparent hover:border-[#223047] hover:bg-white/[0.03] hover:text-[#eef4fb] transition-all shrink-0 whitespace-nowrap"
            >
              uArch &amp; JIT
            </a>
            <a
              href={researchUrl}
              className="px-[9px] py-[3px] rounded-full border border-transparent hover:border-[#223047] hover:bg-white/[0.03] hover:text-[#eef4fb] transition-all shrink-0 whitespace-nowrap"
            >
              Research
            </a>
            <a
              href={writeupUrl}
              className="px-[9px] py-[3px] rounded-full border border-transparent hover:border-[#223047] hover:bg-white/[0.03] hover:text-[#eef4fb] transition-all shrink-0 whitespace-nowrap"
            >
              Writeup
            </a>
          </nav>
          <a
            href={contactUrl}
            className="inline-block px-2 py-[2px] rounded-full border border-transparent text-[#8fa3bc] hover:text-[#eef4fb] hover:border-[rgba(56,189,248,0.45)] hover:bg-[rgba(56,189,248,0.1)] transition-all"
            title="Contact & Author Profile"
          >
            by{' '}
            <strong className="text-[#eef4fb] underline decoration-[rgba(56,189,248,0.55)] underline-offset-2">
              the 0utspoken
            </strong>
          </a>
        </div>
      </div>

      <div className="max-w-[1380px] w-full mx-auto px-[10px] md:px-5 mb-3">
        <header className="bg-[linear-gradient(180deg,rgba(15,22,35,0.92),rgba(11,17,28,0.95))] backdrop-blur border border-[#223047] rounded-[14px] px-4 py-3 flex items-center justify-between gap-3 flex-wrap shadow-[0_18px_42px_rgba(0,0,0,0.35)]">
          {/* Logo and title */}
          <button
            onClick={onHomeClick}
            className="flex items-center gap-3 hover:opacity-85 transition-opacity text-left"
          >
            <div className="w-9 h-9 rounded-lg bg-accent-primary/15 border border-accent-primary/40 flex items-center justify-center shrink-0">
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
              <h1 className="font-mono font-bold text-text-primary text-sm sm:text-base">
                ASLR Bypass Simulator
              </h1>
              <p className="text-xs text-text-secondary">
                Userland Memory Exploitation Lab &bull; by the 0utspoken
              </p>
            </div>
          </button>

          {/* Current level indicator */}
          {currentLevel && (
            <div className="flex items-center gap-2">
              <span className="text-text-secondary text-xs font-mono uppercase tracking-wider">Level</span>
              <span className="bg-accent-primary/20 border border-accent-primary/40 text-accent-primary px-3 py-1 rounded-lg font-mono font-bold text-xs sm:text-sm">
                {currentLevel}/5
              </span>
            </div>
          )}

          {/* Suite navigation Links */}
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
            <a
              href="https://github.com/m4rba4s/ASLR-bypass-simulation"
              target="_blank"
              rel="noopener noreferrer"
              className="text-text-secondary hover:text-text-primary transition-colors text-xs font-mono px-2.5 py-1.5 rounded-lg border border-border-color bg-bg-primary"
            >
              GitHub ↗
            </a>
            <button
              onClick={() => setShowHelp(true)}
              className="text-text-secondary hover:text-text-primary transition-colors p-1 rounded"
              title="How to Play"
              aria-label="Open help guide"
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
        </header>
      </div>

      {showHelp && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowHelp(false)}
        >
          <div
            className="bg-bg-secondary border border-border-color rounded-xl max-w-lg w-full p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border-color pb-3 mb-3">
              <h2 className="font-mono font-bold text-text-primary">
                ASLR Bypass Lab &mdash; Field Guide
              </h2>
              <button
                onClick={() => setShowHelp(false)}
                className="text-xs font-mono px-2 py-1 rounded border border-border-color text-text-secondary hover:text-text-primary"
              >
                Esc
              </button>
            </div>
            <div className="space-y-2.5 text-sm text-text-secondary">
              <p>
                This simulator runs 100% locally in your browser using BigInt virtual address spaces &mdash; no network requests or real binary execution occur.
              </p>
              <ul className="list-disc pl-5 space-y-1 text-xs font-mono">
                <li><strong>Level 1:</strong> Leak libc pointers via printf format strings (<code>%p</code>, <code>%n$p</code>).</li>
                <li><strong>Level 2:</strong> Partial overwrite of low 12 page-aligned bits (unaffected by ASLR).</li>
                <li><strong>Level 3:</strong> Quantify 32-bit vs 64-bit ASLR entropy brute-force feasibility.</li>
                <li><strong>Level 4:</strong> Calculate Heap Spray NOP-sled coverage probability.</li>
                <li><strong>Level 5:</strong> Read GOT, derive <code>libc_base</code>, and chain ROP gadgets.</li>
              </ul>
            </div>
            <div className="mt-4 flex justify-end">
              <button
                onClick={() => setShowHelp(false)}
                className="px-3 py-1.5 rounded-lg bg-accent-primary text-white text-xs font-mono font-semibold"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
