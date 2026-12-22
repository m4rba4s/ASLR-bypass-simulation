# ASLR Bypass Simulator

Live demo: **[https://low-level-labs.org/labs/aslr/](https://low-level-labs.org/labs/aslr/)** • Part of **[Low-Level Labs](https://low-level-labs.org)**

An interactive educational web application for learning ASLR (Address Space Layout Randomization) bypass techniques. This simulator provides a safe, client-side environment to understand memory exploitation concepts used in offensive security.

## Features

- **5 Progressive Levels**: From basic format string leaks to complete ROP chain exploitation
- **Interactive Visualizations**: Real-time memory layout, stack, and heap visualizations
- **100% Client-Side**: No backend required, all simulations run in the browser
- **Safe by Design**: No real code execution, pure JavaScript simulation

## Levels

1. **Format String Info Leak** - Learn to leak memory addresses using printf vulnerabilities
2. **Partial Overwrite** - Exploit page-aligned addresses to bypass ASLR with minimal writes
3. **Brute Force (32-bit)** - Understand why 32-bit ASLR is vulnerable to brute forcing
4. **Heap Spray** - Fill memory with payloads to increase exploitation probability
5. **GOT/PLT Leak + ROP** - Complete exploitation chain with GOT leaks and ROP chains

## Tech Stack

- React 18 + TypeScript
- Vite for fast development and builds
- Tailwind CSS for styling
- No external runtime dependencies

## Getting Started

```bash
# One-command local start
npm install && npm run dev

# Build for production
npm run build
```

## Security

This application is designed with security as a priority:

### What This Simulator Does NOT Do
- No real memory manipulation
- No actual code execution
- No network requests for exploitation
- No eval() or Function() usage
- No dangerouslySetInnerHTML without sanitization

### Recommended CSP Headers for Deployment

```
Content-Security-Policy:
  default-src 'none';
  script-src 'self';
  style-src 'self';
  img-src 'self' data:;
  base-uri 'none';
  form-action 'none';
  frame-ancestors 'none';
```

### Input Sanitization

All user inputs are sanitized:
- Format strings are validated and dangerous specifiers (%n) are blocked
- Hex inputs are validated for format
- Length limits prevent DoS
- HTML entities are escaped for display

## Educational Purpose

This simulator is intended for:
- Security researchers learning exploitation techniques
- CTF players practicing pwn challenges
- Developers understanding vulnerabilities to write secure code
- Students studying computer security

**All techniques demonstrated are for educational and defensive purposes only.**

## Project Structure

```
src/
├── components/
│   ├── common/          # Reusable UI components
│   ├── memory/          # Memory visualization components
│   ├── levels/          # Level-specific components
│   └── layout/          # Layout components
├── simulation/          # Core simulation engine
│   ├── aslr.ts          # ASLR simulation
│   ├── memory.ts        # Stack/Heap simulation
│   ├── formatString.ts  # Safe format string parser
│   ├── rop.ts           # ROP chain builder
│   └── validation.ts    # Level validation
├── hooks/               # React hooks
├── types/               # TypeScript type definitions
├── utils/               # Utility functions
└── data/                # Level configurations
```

## Contributing

Contributions are welcome! Please ensure:
1. No real exploit code is added
2. All inputs remain sanitized
3. Client-side only architecture is maintained

## License

MIT License - Use freely for educational purposes.

## Disclaimer

This tool simulates exploitation techniques for educational purposes only. The authors are not responsible for misuse. Always practice security research ethically and with proper authorization.
