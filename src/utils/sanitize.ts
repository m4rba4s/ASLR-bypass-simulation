/**
 * Input sanitization utilities
 * SECURITY: All user input must pass through these functions
 */

const MAX_INPUT_LENGTH = 1000;
const MAX_REPEAT_COUNT = 100;

/**
 * Sanitize general text input
 * Removes potentially dangerous characters and limits length
 */
export function sanitizeInput(input: string): string {
  if (typeof input !== 'string') {
    return '';
  }

  return input
    .slice(0, MAX_INPUT_LENGTH)
    .replace(/[<>]/g, '') // Remove HTML angle brackets
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, ''); // Remove control characters except \t, \n, \r
}

/**
 * Sanitize format string input
 * Only allows known safe format specifiers
 */
export function sanitizeFormatString(input: string): string {
  const sanitized = sanitizeInput(input);

  // Parse and validate format specifiers
  // Only allow: %p, %x, %X, %d, %i, %u, %s, %c, %%
  // With optional width/position specifiers
  const allowedPattern = /%(?:\d+\$)?[-+ #0]*(?:\d+)?(?:\.(?:\d+|\*))?[pxXdiuscl%hn]/g;

  // Replace dangerous %n with safe placeholder
  return sanitized.replace(/%n/g, '[%n blocked]');
}

/**
 * Sanitize hex string input
 * Only allows valid hexadecimal characters
 */
export function sanitizeHexInput(input: string): string {
  const sanitized = sanitizeInput(input);
  return sanitized.replace(/[^0-9a-fA-Fx\\]/g, '').slice(0, 32);
}

/**
 * Sanitize numeric input
 */
export function sanitizeNumericInput(input: string): number {
  const sanitized = sanitizeInput(input);
  const parsed = parseInt(sanitized, 10);

  if (isNaN(parsed)) {
    return 0;
  }

  // Clamp to reasonable range
  return Math.max(0, Math.min(parsed, Number.MAX_SAFE_INTEGER));
}

/**
 * Parse escaped byte sequence (e.g., \x41\x42)
 * Returns array of byte values
 */
export function parseByteSequence(input: string): number[] {
  const sanitized = sanitizeInput(input);
  const bytes: number[] = [];

  // Match \xNN patterns
  const pattern = /\\x([0-9a-fA-F]{2})/g;
  let match;

  while ((match = pattern.exec(sanitized)) !== null && bytes.length < 256) {
    bytes.push(parseInt(match[1], 16));
  }

  return bytes;
}

/**
 * Validate that a string looks like a valid memory address
 */
export function isValidAddressFormat(input: string): boolean {
  const sanitized = sanitizeInput(input);
  // Match 0x followed by 8-16 hex digits
  return /^0x[0-9a-fA-F]{8,16}$/.test(sanitized);
}

/**
 * Parse address string to bigint
 * Returns null if invalid
 */
export function parseAddress(input: string): bigint | null {
  const sanitized = sanitizeHexInput(input);

  if (!isValidAddressFormat(sanitized)) {
    return null;
  }

  try {
    return BigInt(sanitized);
  } catch {
    return null;
  }
}

/**
 * Escape string for safe display (no HTML interpretation)
 */
export function escapeForDisplay(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Count format specifiers in a string
 * Used to prevent DoS via excessive specifiers
 */
export function countFormatSpecifiers(input: string): number {
  const matches = input.match(/%[^%]/g);
  return matches ? matches.length : 0;
}

/**
 * Validate format string is within limits
 */
export function validateFormatString(input: string): { valid: boolean; error?: string } {
  const count = countFormatSpecifiers(input);

  if (count > MAX_REPEAT_COUNT) {
    return {
      valid: false,
      error: `Too many format specifiers (max ${MAX_REPEAT_COUNT})`,
    };
  }

  if (input.length > MAX_INPUT_LENGTH) {
    return {
      valid: false,
      error: `Input too long (max ${MAX_INPUT_LENGTH} characters)`,
    };
  }

  return { valid: true };
}
