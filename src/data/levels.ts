import type { LevelConfig, LevelId, ASLRConfig } from '@/types';

export const LEVEL_CONFIGS: Record<LevelId, LevelConfig> = {
  1: {
    id: 1,
    title: 'Format String Info Leak',
    subtitle: 'Leaking memory through printf vulnerabilities',
    description: `Format string vulnerabilities occur when user input is passed directly to printf() or similar functions without proper format specifiers. This allows attackers to read values from the stack using format specifiers like %p, %x, or %s.

In this level, you'll learn how to use format strings to leak memory addresses from the stack. These leaked addresses can reveal the location of libc, the stack, or the binary itself - breaking ASLR.

The key insight is that printf() reads arguments from the stack. If we control the format string, we control how many "arguments" are read, even if they weren't intended to be arguments at all.`,
    objective: 'Leak the libc base address from the stack using format string specifiers',
    hints: [
      'Start with a simple %p to see what gets leaked from the stack',
      'Use multiple %p specifiers to walk through stack values: %p.%p.%p.%p',
      'Look for addresses starting with 0x7f... - these are typically libc addresses on 64-bit Linux',
    ],
    realWorldExamples: [
      'CVE-2012-0809: sudo format string vulnerability allowed local privilege escalation',
    ],
  },
  2: {
    id: 2,
    title: 'Partial Overwrite',
    subtitle: 'Exploiting page-aligned addresses',
    description: `ASLR randomizes the base addresses of memory regions, but it operates at page granularity (4KB = 0x1000 bytes). This means the lower 12 bits (3 hex digits) of any address have zero entropy and are NOT randomized.

A 1-byte overwrite (lower 8 bits) stays entirely inside the fixed page offset and is deterministic (e.g. 0x7f2a8c4b1234 → 0x7f2a8c4b1278). Overwriting 2 bytes (16 bits = 4 hex digits, e.g. 0x…1234 → 0x…5678) also touches bits 12–15, which are randomized by ASLR — without an info leak, that nibble gives a 1/16 (6.25%) chance of success.`,
    objective: 'Redirect execution to the win() function by overwriting only the last 2 bytes of the return address',
    hints: [
      'Look at the current return address and the win() function address - notice they share the same upper bytes',
      'The lower 12 bits (3 hex digits) have zero entropy; overwriting 12–16 bits (3–4 hex digits, 2 bytes) touches 4 randomized bits (1/16 chance without a leak)',
      'Enter the bytes in little-endian order (LSB first)',
    ],
    realWorldExamples: [
      'Partial overwrites are commonly used in heap exploitation when full ASLR bypass is not available',
      'PIE binaries have zero entropy in the lower 12 bits (4KB page alignment), making 1-byte deterministic and 2-byte (1/16) partial overwrites viable',
    ],
  },
  3: {
    id: 3,
    title: 'Brute Force Attack',
    subtitle: 'Exploiting low entropy on 32-bit systems',
    description: `32-bit systems have significantly less address space than 64-bit systems, resulting in lower ASLR entropy. On many 32-bit Linux systems, ASLR only provides 8-12 bits of entropy for various memory regions.

With only 8 bits of entropy, there are only 256 possible base addresses. On a fork()-style server that preserves the same address layout across worker crashes (modeled here), you need ~128 sequential attempts on average. If the process instead restarts with fresh ASLR randomization after each crash, each try is independent — averaging 256 attempts, with a 50% cumulative chance at ~177 attempts (1 - (255/256)^177 ≈ 0.5).

This technique is why 64-bit systems are strongly recommended for security-critical applications - they provide 28+ bits of entropy, making brute force computationally infeasible.`,
    objective: 'Successfully brute force the libc base address on a 32-bit system',
    hints: [
      '8 bits of entropy = 2^8 = 256 possible addresses',
      'Preserved layout (fork): ~128 attempts on average; fresh ASLR restart per crash: 256 avg, ~177 for 50% cumulative chance',
      'Watch the attempt counter and probability indicator as you attack',
    ],
    realWorldExamples: [
      'Shacham et al., "On the Effectiveness of Address-Space Randomization" (CCS 2004): demonstrated practical brute-force bypass of 32-bit ASLR against Apache httpd in minutes',
      'Many IoT devices run 32-bit Linux with weak ASLR, making them vulnerable to brute force attacks',
    ],
  },
  4: {
    id: 4,
    title: 'Heap Spray',
    subtitle: 'Increasing hit probability through memory flooding',
    description: `Heap spraying is a technique where an attacker fills large portions of the heap with copies of their payload (typically NOP sled + shellcode). By covering a significant percentage of the addressable heap space, any jump to a random heap address has a reasonable chance of landing in the attacker's payload.

The NOP sled (no-operation instructions) provides a "landing zone" - execution can start anywhere in the sled and will eventually slide into the shellcode.

This technique is particularly effective in browsers and applications that allow JavaScript or other scripting to allocate large amounts of memory.`,
    objective: 'Achieve >90% heap coverage to guarantee successful payload execution',
    hints: [
      'Each spray unit contains NOP sled + shellcode',
      'More spray = higher probability of hitting your payload',
      'Watch the coverage percentage increase as you spray',
    ],
    realWorldExamples: [
      'CVE-2012-1889: MSXML heap spray exploitation in Internet Explorer',
      'Many Flash Player exploits used ActionScript for heap spraying before Flash was deprecated',
    ],
  },
  5: {
    id: 5,
    title: 'GOT/PLT Leak + ROP Chain',
    subtitle: 'The complete exploitation chain',
    description: `Combine every technique from the previous levels into an end-to-end modern exploit chain: leak a runtime libc address via GOT/PLT, compute the randomized libc base, and build a ROP chain to spawn a shell.

1. **Leak Phase**: Use an information disclosure vulnerability to read the GOT (Global Offset Table) and leak a libc function's runtime address.

2. **Calculate Phase**: Knowing a libc function's address and its offset within libc, calculate the libc base address.

3. **ROP Chain Phase**: With the libc base known, calculate addresses of useful functions (system, execve) and gadgets to build a Return-Oriented Programming chain.

4. **Exploit Phase**: Trigger the vulnerability to hijack control flow and execute your ROP chain.

This represents a realistic modern exploitation scenario against a protected binary.`,
    objective: 'Complete the full exploit chain: leak GOT, calculate libc base, build ROP chain, and get a shell',
    hints: [
      'Start by leaking puts@GOT - the address shown is puts\' runtime address in libc',
      'libc_base = leaked_address - puts_offset (check the libc info panel for offsets)',
      'Build your ROP chain: pop rdi; ret → &"/bin/sh" → system()',
    ],
    realWorldExamples: [
      'Most modern CTF pwn challenges follow this exact pattern',
      'Two-stage infoleak + ROP chains remain a standard pattern against ASLR + NX userland binaries (especially when Full RELRO is disabled or after leaking a libc/stack pointer)',
    ],
  },
};

export const ASLR_PRESETS: Record<string, ASLRConfig> = {
  'linux-64': {
    stackEntropy: 28,
    heapEntropy: 28,
    libcEntropy: 28,
    pieEntropy: 28,
    is32Bit: false,
  },
  'linux-32': {
    stackEntropy: 8,
    heapEntropy: 13,
    libcEntropy: 8,
    pieEntropy: 8,
    is32Bit: true,
  },
  'disabled': {
    stackEntropy: 0,
    heapEntropy: 0,
    libcEntropy: 0,
    pieEntropy: 0,
    is32Bit: false,
  },
};

// Simulated libc offsets (realistic values)
export const LIBC_OFFSETS = {
  puts: 0x84420n,
  printf: 0x64e10n,
  system: 0x52290n,
  execve: 0xe62f0n,
  binsh: 0x1b45bdn, // "/bin/sh" string
  popRdiRet: 0x27725n,
  popRsiRet: 0x28a29n,
  popRdxRet: 0x1087b9n,
  ret: 0x26699n,
};

// Scoring
export const SCORING = {
  baseCompletion: 1000,
  noHintsBonus: 500,
  speedBonus: 250, // if completed in under N attempts
  perfectBonus: 100, // per attempt under par
};
