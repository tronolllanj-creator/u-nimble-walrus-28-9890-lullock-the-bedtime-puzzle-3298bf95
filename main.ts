import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const __dirname = dirname(fileURLToPath(import.meta.url));

const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: {
    max: 4,
    max_bytes: 262144,
  },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

interface RefusalItem {
  path?: string;
  reason?: string;
  message?: string;
  code?: string;
  [key: string]: unknown;
}

interface DossierErrorLike extends Error {
  refusals?: RefusalItem[];
  details?: RefusalItem[];
  errors?: RefusalItem[];
}

function refusalReport(err: unknown): string {
  const lines: string[] = [];
  lines.push('Dossier generation failed with refusals:');
  
  if (err instanceof DossierError) {
    lines.push(`Error: ${err.message}`);
    const maybeErr = err as DossierErrorLike;
    const refusals = maybeErr.refusals || maybeErr.details || maybeErr.errors;
    
    if (Array.isArray(refusals) && refusals.length > 0) {
      for (const ref of refusals) {
        const pathStr = ref.path ? ` [path: ${ref.path}]` : '';
        const reasonStr = ref.reason || ref.message || ref.code || JSON.stringify(ref);
        lines.push(` -${pathStr} ${reasonStr}`);
      }
    } else {
      lines.push(` (No detailed refusal array found on DossierError, dumping properties: ${Object.keys(err).join(', ')})`);
      lines.push(String(err.stack || err));
    }
  } else if (err instanceof Error) {
    lines.push(`Unexpected error: ${err.message}`);
    if (err.stack) {
      lines.push(err.stack);
    }
  } else {
    lines.push(`Unknown error: ${String(err)}`);
  }
  
  return lines.join('\n');
}

function main(): void {
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR || join(__dirname, 'output');
  
  console.log('LULLOCK build starting...');
  console.log(`Target output directory: ${outputDir}`);

  try {
    mkdirSync(outputDir, { recursive: true });
  } catch (err) {
    console.error(`Failed to create output directory ${outputDir}:`, err);
    process.exit(1);
  }

  const gameSrc = join(__dirname, 'game');
  const gameDest = join(outputDir, 'game');
  if (existsSync(gameSrc)) {
    console.log(`Copying game/ to ${gameDest}...`);
    try {
      cpSync(gameSrc, gameDest, { recursive: true });
    } catch (err) {
      console.error('Failed to copy game/ directory:', err);
      process.exit(1);
    }
  } else {
    console.warn(`Warning: game/ directory not found at ${gameSrc}`);
  }

  const screenshotsSrc = join(__dirname, 'screenshots');
  const screenshotsDest = join(outputDir, 'screenshots');
  if (existsSync(screenshotsSrc)) {
    console.log(`Copying screenshots/ to ${screenshotsDest}...`);
    try {
      cpSync(screenshotsSrc, screenshotsDest, { recursive: true });
    } catch (err) {
      console.error('Failed to copy screenshots/ directory:', err);
      process.exit(1);
    }
  } else {
    console.warn(`Warning: screenshots/ directory not found at ${screenshotsSrc}`);
  }

  console.log('Building dossier with caps:', JSON.stringify(CAPS, null, 2));
  
  // buildDossier returns the dossier bytes (a Uint8Array): write them raw, exactly as the kit library produces them, so the gate's byte-for-byte dossier check passes. Never JSON.stringify them.
  let dossierBytes;
  try {
    dossierBytes = buildDossier(outputDir, CAPS);
  } catch (err) {
    console.error('\n' + refusalReport(err));
    process.exit(1);
  }

  const dossierPath = join(outputDir, 'dossier.json');
  console.log(`Writing dossier to ${dossierPath}...`);
  try {
    writeFileSync(dossierPath, dossierBytes);
  } catch (err) {
    console.error(`Failed to write dossier.json to ${dossierPath}:`, err);
    process.exit(1);
  }

  console.log('LULLOCK build completed successfully.');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
