#!/usr/bin/env node
// scripts/build.js - Build gpu-table and @gpu-table/react, report bundle sizes

import { build } from 'esbuild';
import { gzipSync, brotliCompressSync, constants as zlibConstants } from 'node:zlib';
import { readFileSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const DIST = 'dist';

rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST, { recursive: true });

const shared = {
  bundle: true,
  format: 'esm',
  target: 'es2022',
  platform: 'browser',
  treeShaking: true,
};

async function buildAndMeasure(name, entry, outfile, external = []) {
  // Minified
  await build({
    ...shared,
    entryPoints: [entry],
    outfile: join(DIST, outfile),
    minify: true,
    external,
  });

  // Unminified (for reference)
  await build({
    ...shared,
    entryPoints: [entry],
    outfile: join(DIST, outfile.replace('.min.js', '.js')),
    minify: false,
    external,
  });

  const minified = readFileSync(join(DIST, outfile));
  const unminified = readFileSync(join(DIST, outfile.replace('.min.js', '.js')));
  const gzipped = gzipSync(minified);
  const brotli = tryBrotli(minified);

  return {
    name,
    raw: unminified.length,
    min: minified.length,
    gzip: gzipped.length,
    brotli: brotli?.length ?? null,
  };
}

function tryBrotli(buf) {
  try {
    return brotliCompressSync(buf, {
      params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 11 }
    });
  } catch {
    return null;
  }
}

function formatBytes(bytes) {
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}

function printTable(results) {
  console.log('\n' + '='.repeat(72));
  console.log('  Bundle Size Report');
  console.log('='.repeat(72));
  console.log(`  ${'Package'.padEnd(28)} ${'Raw'.padStart(10)} ${'Minified'.padStart(10)} ${'Gzipped'.padStart(10)}`);
  console.log(`  ${'─'.repeat(28)} ${'─'.repeat(10)} ${'─'.repeat(10)} ${'─'.repeat(10)}`);

  for (const r of results) {
    console.log(`  ${r.name.padEnd(28)} ${formatBytes(r.raw).padStart(10)} ${formatBytes(r.min).padStart(10)} ${formatBytes(r.gzip).padStart(10)}`);
  }

  console.log('');
}

async function main() {
  console.log('Building gpu-table...\n');

  const results = [];

  results.push(await buildAndMeasure(
    'gpu-table (core)',
    'src/index.js',
    'gpu-table.min.js',
  ));

  results.push(await buildAndMeasure(
    '@gpu-table/react',
    'packages/react/index.js',
    'gpu-table-react.min.js',
    ['react', 'react-dom', 'react/jsx-runtime'],
  ));

  // Combined (core + react)
  const coreMin = readFileSync(join(DIST, 'gpu-table.min.js'));
  const reactMin = readFileSync(join(DIST, 'gpu-table-react.min.js'));
  const combinedMin = Buffer.concat([coreMin, reactMin]);
  const combinedGzip = gzipSync(combinedMin);

  results.push({
    name: 'Total (core + react)',
    raw: readFileSync(join(DIST, 'gpu-table.js')).length + readFileSync(join(DIST, 'gpu-table-react.js')).length,
    min: combinedMin.length,
    gzip: combinedGzip.length,
    brotli: null,
  });

  printTable(results);

  // Output machine-readable line for README automation
  const core = results[0];
  const react = results[1];
  const total = results[2];
  console.log('--- README snippet ---');
  console.log(`| Package | Raw | Minified | Gzipped |`);
  console.log(`|---------|-----|----------|---------|`);
  console.log(`| \`gpu-table\` (core) | ${formatBytes(core.raw)} | ${formatBytes(core.min)} | ${formatBytes(core.gzip)} |`);
  console.log(`| \`@gpu-table/react\` | ${formatBytes(react.raw)} | ${formatBytes(react.min)} | ${formatBytes(react.gzip)} |`);
  console.log(`| **Total** | **${formatBytes(total.raw)}** | **${formatBytes(total.min)}** | **${formatBytes(total.gzip)}** |`);
  console.log('');
}

main().catch(console.error);
