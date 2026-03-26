#!/usr/bin/env node
// bench/run.js - Standalone benchmark runner. Outputs formatted results table.
// Usage: node bench/run.js [--rows 1000000] [--runs 3]

import { GPUTable } from '../src/index.js';

const args = process.argv.slice(2);
const getArg = (name, fallback) => {
  const idx = args.indexOf(name);
  return idx !== -1 && args[idx + 1] ? Number(args[idx + 1]) : fallback;
};

const ROWS_1M = getArg('--rows', 1_000_000);
const ROWS_10M = ROWS_1M * 10;
const RUNS = getArg('--runs', 3);

function median(arr) {
  const sorted = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

async function bench(name, cpuFn, gpuFn, runs = RUNS) {
  // Warmup
  cpuFn();
  await gpuFn();

  const cpuTimes = [];
  const gpuTimes = [];

  for (let i = 0; i < runs; i++) {
    const cpuStart = performance.now();
    cpuFn();
    cpuTimes.push(performance.now() - cpuStart);

    const gpuStart = performance.now();
    await gpuFn();
    gpuTimes.push(performance.now() - gpuStart);
  }

  const cpuMs = median(cpuTimes);
  const gpuMs = median(gpuTimes);
  const speedup = cpuMs / gpuMs;

  return { name, cpuMs, gpuMs, speedup };
}

function formatMs(ms) {
  return ms >= 1000 ? `${(ms / 1000).toFixed(2)}s` : `${ms.toFixed(1)}ms`;
}

function printTable(title, results) {
  console.log(`\n${'='.repeat(72)}`);
  console.log(`  ${title}`);
  console.log(`${'='.repeat(72)}`);
  console.log(`  ${'Scenario'.padEnd(38)} ${'CPU'.padStart(9)} ${'GPU'.padStart(9)} ${'Speedup'.padStart(9)}`);
  console.log(`  ${'─'.repeat(38)} ${'─'.repeat(9)} ${'─'.repeat(9)} ${'─'.repeat(9)}`);

  for (const r of results) {
    const speedStr = r.speedup >= 1
      ? `\x1b[32m${r.speedup.toFixed(1)}x\x1b[0m`
      : `\x1b[31m${r.speedup.toFixed(1)}x\x1b[0m`;
    console.log(`  ${r.name.padEnd(38)} ${formatMs(r.cpuMs).padStart(9)} ${formatMs(r.gpuMs).padStart(9)} ${speedStr.padStart(18)}`);
  }
}

async function run() {
  console.log(`\nGPUTable Benchmark — ${RUNS} runs, median times`);
  console.log(`Node ${process.version}, ${process.platform} ${process.arch}`);

  // --- 1M rows ---
  console.log(`\nGenerating ${(ROWS_1M / 1e6).toFixed(0)}M rows...`);
  const data1M = Array.from({ length: ROWS_1M }, (_, i) => ({
    id: i,
    revenue: Math.random() * 10000,
    quantity: Math.floor(Math.random() * 500),
    discount: Math.random() * 50,
    region: i % 5,
    active: i % 3 !== 0 ? 1 : 0,
    timestamp: Math.floor(Date.now() / 1000 - Math.random() * 86400 * 365),
  }));

  const schema = {
    columns: [
      { name: 'id', type: 'u32' },
      { name: 'revenue', type: 'f32' },
      { name: 'quantity', type: 'u32' },
      { name: 'discount', type: 'f32' },
      { name: 'region', type: 'u32' },
      { name: 'active', type: 'u32' },
      { name: 'timestamp', type: 'u32' },
    ]
  };

  const t1M = await GPUTable.from(data1M, { schema });
  t1M._planner.setGPUAvailable(true);

  const results1M = [];

  results1M.push(await bench('Filter (revenue > 5000)',
    () => t1M.filter('revenue', '>', 5000).using('cpu').count(),
    () => t1M.filter('revenue', '>', 5000).using('gpu').countAsync()));

  results1M.push(await bench('Sort (top 100)',
    () => t1M.sort('revenue', 'desc').first(100).using('cpu').toArray(),
    () => t1M.sort('revenue', 'desc').first(100).using('gpu').toArrayAsync()));

  results1M.push(await bench('Dashboard (3 AND filters)',
    () => t1M.filter('revenue', '>', 2000).filter('active', '==', 1).filter('region', '==', 0).using('cpu').count(),
    () => t1M.filter('revenue', '>', 2000).filter('active', '==', 1).filter('region', '==', 0).using('gpu').countAsync()));

  results1M.push(await bench('Paginated table',
    () => t1M.filter('revenue', '>', 1000).filter('active', '==', 1).sort('revenue', 'desc').slice(500, 50).using('cpu').toArray(),
    () => t1M.filter('revenue', '>', 1000).filter('active', '==', 1).sort('revenue', 'desc').slice(500, 50).using('gpu').toArrayAsync()));

  results1M.push(await bench('KPI cards (filtered agg)',
    () => t1M.filter('active', '==', 1).filter('revenue', '>', 500).agg('revenue', ['count', 'sum', 'mean']),
    () => t1M.filter('active', '==', 1).filter('revenue', '>', 500).using('gpu').aggAsync('revenue', ['count', 'sum', 'mean'])));

  const now = Math.floor(Date.now() / 1000);
  const d30 = now - 86400 * 30;
  results1M.push(await bench('Time range (between)',
    () => t1M.filter('timestamp', 'between', [d30, now]).using('cpu').count(),
    () => t1M.filter('timestamp', 'between', [d30, now]).using('gpu').countAsync()));

  results1M.push(await bench('Heavy (4 filters + sort + top 100)',
    () => t1M.filter('revenue', '>', 1000).filter('quantity', '>', 50).filter('discount', '<', 20).filter('active', '==', 1).sort('revenue', 'desc').first(100).using('cpu').toArray(),
    () => t1M.filter('revenue', '>', 1000).filter('quantity', '>', 50).filter('discount', '<', 20).filter('active', '==', 1).sort('revenue', 'desc').first(100).using('gpu').toArrayAsync()));

  printTable(`${(ROWS_1M / 1e6).toFixed(0)}M Rows`, results1M);
  t1M.destroy();

  // --- 10M rows ---
  console.log(`\nGenerating ${(ROWS_10M / 1e6).toFixed(0)}M rows...`);
  const data10M = Array.from({ length: ROWS_10M }, (_, i) => ({
    id: i,
    revenue: Math.random() * 10000,
    quantity: Math.floor(Math.random() * 500),
    discount: Math.random() * 50,
    region: i % 5,
    active: i % 3 !== 0 ? 1 : 0,
    timestamp: Math.floor(Date.now() / 1000 - Math.random() * 86400 * 365),
  }));

  const t10M = await GPUTable.from(data10M, { schema });
  t10M._planner.setGPUAvailable(true);

  const results10M = [];

  results10M.push(await bench('Filter (revenue > 5000)',
    () => t10M.filter('revenue', '>', 5000).using('cpu').count(),
    () => t10M.filter('revenue', '>', 5000).using('gpu').countAsync()));

  results10M.push(await bench('Sort (top 100)',
    () => t10M.sort('revenue', 'desc').first(100).using('cpu').toArray(),
    () => t10M.sort('revenue', 'desc').first(100).using('gpu').toArrayAsync()));

  results10M.push(await bench('Dashboard (3 AND filters)',
    () => t10M.filter('revenue', '>', 2000).filter('active', '==', 1).filter('region', '==', 0).using('cpu').count(),
    () => t10M.filter('revenue', '>', 2000).filter('active', '==', 1).filter('region', '==', 0).using('gpu').countAsync()));

  results10M.push(await bench('Paginated table',
    () => t10M.filter('revenue', '>', 1000).filter('active', '==', 1).sort('revenue', 'desc').slice(500, 50).using('cpu').toArray(),
    () => t10M.filter('revenue', '>', 1000).filter('active', '==', 1).sort('revenue', 'desc').slice(500, 50).using('gpu').toArrayAsync()));

  results10M.push(await bench('Time range (between)',
    () => t10M.filter('timestamp', 'between', [d30, now]).using('cpu').count(),
    () => t10M.filter('timestamp', 'between', [d30, now]).using('gpu').countAsync()));

  results10M.push(await bench('Heavy (4 filters + sort + top 100)',
    () => t10M.filter('revenue', '>', 1000).filter('quantity', '>', 50).filter('discount', '<', 20).filter('active', '==', 1).sort('revenue', 'desc').first(100).using('cpu').toArray(),
    () => t10M.filter('revenue', '>', 1000).filter('quantity', '>', 50).filter('discount', '<', 20).filter('active', '==', 1).sort('revenue', 'desc').first(100).using('gpu').toArrayAsync()));

  printTable(`${(ROWS_10M / 1e6).toFixed(0)}M Rows`, results10M);
  t10M.destroy();

  // --- Scaling ---
  const sizes = [100_000, 500_000, 1_000_000, 5_000_000, 10_000_000];
  const scalingResults = [];

  for (const size of sizes) {
    const label = size >= 1_000_000 ? `${(size / 1e6).toFixed(0)}M` : `${(size / 1000).toFixed(0)}K`;
    console.log(`\nScaling: ${label} rows...`);

    const d = Array.from({ length: size }, (_, i) => ({ id: i, score: Math.random() * 100 }));
    const t = await GPUTable.from(d, { schema: { columns: [{ name: 'id', type: 'u32' }, { name: 'score', type: 'f32' }] } });
    t._planner.setGPUAvailable(true);

    const r = await bench(`${label} filter+sort+top100`,
      () => t.filter('score', '>', 50).sort('score', 'desc').first(100).using('cpu').toArray(),
      () => t.filter('score', '>', 50).sort('score', 'desc').first(100).using('gpu').toArrayAsync());

    scalingResults.push(r);
    t.destroy();
  }

  printTable('Scaling: filter + sort + top 100', scalingResults);

  console.log('\nDone.\n');
}

run().catch(console.error);
