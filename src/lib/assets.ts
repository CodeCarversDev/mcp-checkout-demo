import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * First existing file among `candidates`, then `<cwd>/<cwdRelative>`.
 *
 * Source (`src/...`, run by tsx and Vitest) and compiled output
 * (`dist/server/...`) sit at different depths, and a host may run either, so
 * callers pass one literal `new URL(..., import.meta.url)` per layout. Literal
 * URLs also let deploy tracing see the file.
 */
export function resolveAsset(candidates: readonly URL[], cwdRelative: string): string {
  for (const candidate of candidates) {
    const file = fileURLToPath(candidate);
    if (existsSync(file)) return file;
  }
  const fromCwd = path.join(process.cwd(), cwdRelative);
  if (existsSync(fromCwd)) return fromCwd;
  throw new Error(`Asset not found: ${cwdRelative}`);
}

/** The bundled card HTML (`pnpm build:card` writes it to `dist/card`). */
export function readCardHtml(): Promise<string> {
  const file = resolveAsset(
    [
      // src/lib/assets.ts → dist/card
      new URL('../../dist/card/mcp-app.html', import.meta.url),
      // dist/server/lib/assets.js → dist/card
      new URL('../../card/mcp-app.html', import.meta.url),
    ],
    'dist/card/mcp-app.html'
  );
  return readFile(file, 'utf8');
}
