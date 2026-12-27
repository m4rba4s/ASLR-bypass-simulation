/**
 * Level Validation Logic
 * Validates user solutions for each level
 */

import type { ValidationResult, MemoryRegion } from '@/types';
import { ASLRSimulator } from './aslr';
import { LIBC_OFFSETS } from '@/data/levels';
import { parseAddress } from '@/utils/sanitize';

/**
 * Level 1: Validate that user correctly identified libc base
 */
export function validateLevel1(
  aslr: ASLRSimulator,
  leakedAddress: bigint,
  userAnswer: string
): ValidationResult {
  const userBase = parseAddress(userAnswer);

  if (userBase === null) {
    return {
      isValid: false,
      message: 'Invalid address format. Use 0x followed by hex digits.',
    };
  }

  const actualBase = aslr.getBase('libc');

  // User needs to identify the libc base from the leaked address
  // The leaked address should be within libc
  if (!aslr.verifyLeak(leakedAddress, 'libc')) {
    return {
      isValid: false,
      message: 'The leaked address is not a libc address. Try leaking more values.',
    };
  }

  // Check if user's answer matches actual base (page-aligned)
  const userBasePageAligned = (userBase >> 12n) << 12n;
  const actualBasePageAligned = (actualBase >> 12n) << 12n;

  if (userBasePageAligned === actualBasePageAligned) {
    return {
      isValid: true,
      message: 'Correct! You successfully identified the libc base address.',
      details: `Actual libc base: 0x${actualBase.toString(16)}`,
    };
  }

  // Provide hint about the calculation
  const difference = leakedAddress - actualBase;
  return {
    isValid: false,
    message: 'Incorrect libc base address.',
    details: `Hint: The leaked address offset from base is approximately 0x${difference.toString(16)}`,
  };
}

/**
 * Level 2: Validate partial overwrite solution
 */
export function validateLevel2(
  originalRetAddr: bigint,
  winFunctionAddr: bigint,
  overwriteBytes: number[]
): ValidationResult {
  if (overwriteBytes.length === 0) {
    return {
      isValid: false,
      message: 'No bytes provided for overwrite.',
    };
  }

  if (overwriteBytes.length > 6) {
    return {
      isValid: false,
      message: 'Too many bytes! Partial overwrite should modify only 2-4 bytes.',
      details: 'The point of partial overwrite is to only change the lower bytes.',
    };
  }

  // Apply the overwrite (little-endian)
  let newAddr = originalRetAddr;
  for (let i = 0; i < overwriteBytes.length; i++) {
    // Clear the target byte
    const mask = ~(0xffn << BigInt(i * 8));
    newAddr = newAddr & mask;
    // Set the new byte
    newAddr = newAddr | (BigInt(overwriteBytes[i]) << BigInt(i * 8));
  }

  if (newAddr === winFunctionAddr) {
    return {
      isValid: true,
      message: 'Success! The return address now points to win()!',
      details: `Original: 0x${originalRetAddr.toString(16)}\nModified: 0x${newAddr.toString(16)}`,
    };
  }

  // Check if upper bytes are preserved
  const shiftBits = BigInt(overwriteBytes.length * 8);
  if ((newAddr >> shiftBits) !== (originalRetAddr >> shiftBits)) {
    return {
      isValid: false,
      message: 'You overwrote too many bytes!',
      details: 'The upper bytes should remain unchanged.',
    };
  }

  return {
    isValid: false,
    message: 'Incorrect target address.',
    details: `Your overwrite results in 0x${newAddr.toString(16)}\nTarget: 0x${winFunctionAddr.toString(16)}`,
  };
}

/**
 * Level 3: Validate brute force attempt
 */
export function validateLevel3(
  aslr: ASLRSimulator,
  guessedBase: bigint,
  attempts: number
): ValidationResult {
  const actualBase = aslr.getBase('libc');
  const isCorrect = guessedBase === actualBase;

  if (isCorrect) {
    const entropy = aslr.getEntropyBits('libc');
    const space = 2 ** entropy;
    const expectedForkAttempts = 2 ** (entropy - 1);
    const fiftyPctFresh = Math.ceil(Math.log(0.5) / Math.log(1 - 1 / space));

    let message = `SUCCESS after ${attempts} attempts!`;
    if (attempts < expectedForkAttempts / 2) {
      message += ' (Lucky!)';
    } else if (attempts > expectedForkAttempts * 2) {
      message += ' (Unlucky, but persistence pays off!)';
    }

    return {
      isValid: true,
      message,
      details: `Entropy: ${entropy} bits\nPossible bases: ${space}\nFork (preserved layout) avg: ~${expectedForkAttempts}\nFresh restart avg: ${space} (50% at ~${fiftyPctFresh})`,
    };
  }

  return {
    isValid: false,
    message: `Attempt ${attempts}: CRASH - Wrong base address`,
    details: `Tried: 0x${guessedBase.toString(16)}`,
  };
}

/**
 * Level 4: Validate heap spray coverage
 */
export function validateLevel4(coverage: number): ValidationResult {
  if (coverage >= 90) {
    return {
      isValid: true,
      message: `${coverage.toFixed(1)}% coverage achieved! Payload execution guaranteed.`,
      details: 'With >90% heap coverage, any random jump to heap will land in your payload.',
    };
  }

  if (coverage >= 50) {
    return {
      isValid: false,
      message: `${coverage.toFixed(1)}% coverage - Good progress, keep spraying!`,
      details: 'You need 90% coverage for reliable exploitation.',
    };
  }

  return {
    isValid: false,
    message: `${coverage.toFixed(1)}% coverage - More spray needed.`,
    details: 'Heap spray requires significant memory allocation to be effective.',
  };
}

/**
 * Level 5: Validate full ROP chain exploitation
 */
export interface Level5State {
  stage: 'leak' | 'calculate' | 'rop' | 'exploit';
  gotLeaked: boolean;
  leakedAddress?: bigint;
  calculatedBase?: bigint;
  ropChainValid: boolean;
}

export function validateLevel5Stage(
  aslr: ASLRSimulator,
  state: Level5State,
  input: string
): { result: ValidationResult; newState: Level5State } {
  const newState = { ...state };

  switch (state.stage) {
    case 'leak': {
      // Validate GOT leak
      const putsGot = aslr.getBase('libc') + LIBC_OFFSETS.puts;
      const inputAddr = parseAddress(input);

      if (inputAddr === null) {
        return {
          result: { isValid: false, message: 'Invalid address format' },
          newState,
        };
      }

      // User should read from GOT and get the runtime address
      if (inputAddr === putsGot) {
        newState.gotLeaked = true;
        newState.leakedAddress = putsGot;
        newState.stage = 'calculate';

        return {
          result: {
            isValid: true,
            message: 'Successfully leaked puts@GOT!',
            details: `Leaked address: 0x${putsGot.toString(16)}`,
          },
          newState,
        };
      }

      return {
        result: { isValid: false, message: 'Incorrect GOT entry' },
        newState,
      };
    }

    case 'calculate': {
      const inputBase = parseAddress(input);

      if (inputBase === null) {
        return {
          result: { isValid: false, message: 'Invalid address format' },
          newState,
        };
      }

      const actualBase = aslr.getBase('libc');

      if (inputBase === actualBase) {
        newState.calculatedBase = actualBase;
        newState.stage = 'rop';

        return {
          result: {
            isValid: true,
            message: 'Correct! libc base calculated successfully.',
            details: `libc base: 0x${actualBase.toString(16)}\nFormula: leaked_puts - puts_offset = base`,
          },
          newState,
        };
      }

      return {
        result: {
          isValid: false,
          message: 'Incorrect libc base',
          details: `Remember: libc_base = leaked_address - function_offset\nputs offset: 0x${LIBC_OFFSETS.puts.toString(16)}`,
        },
        newState,
      };
    }

    case 'rop': {
      // ROP chain validation is handled by ROPChainBuilder
      // This stage just checks if user is ready
      newState.ropChainValid = true;
      newState.stage = 'exploit';

      return {
        result: {
          isValid: true,
          message: 'ROP chain looks good! Ready to exploit.',
        },
        newState,
      };
    }

    case 'exploit': {
      if (state.ropChainValid) {
        return {
          result: {
            isValid: true,
            message: '🎉 SHELL OBTAINED! Exploitation successful!',
            details: 'You have completed the full ASLR bypass chain:\n1. Leaked GOT entry\n2. Calculated libc base\n3. Built ROP chain\n4. Achieved code execution',
          },
          newState,
        };
      }

      return {
        result: { isValid: false, message: 'ROP chain not ready' },
        newState,
      };
    }

    default:
      return {
        result: { isValid: false, message: 'Unknown stage' },
        newState,
      };
  }
}

/**
 * Generic validation helper
 */
export function createValidator(
  expectedRegion: MemoryRegion,
  aslr: ASLRSimulator
): (address: bigint) => boolean {
  return (address: bigint) => {
    const base = aslr.getBase(expectedRegion);
    // Check if address is within reasonable range of base
    const maxOffset = 0x400000n; // 4MB
    return address >= base && address < base + maxOffset;
  };
}
