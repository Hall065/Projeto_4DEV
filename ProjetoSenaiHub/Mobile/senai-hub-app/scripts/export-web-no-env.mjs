import { spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outputDirectory = await mkdtemp(path.join(tmpdir(), 'senai-hub-ci-export-'));
const expoCli = path.join(projectRoot, 'node_modules', 'expo', 'bin', 'cli');
const mebibyte = 1024 * 1024;
const entryBudget = Number(process.env.SENAI_WEB_ENTRY_BUDGET_BYTES ?? 6 * mebibyte);
const totalBudget = Number(process.env.SENAI_WEB_TOTAL_JS_BUDGET_BYTES ?? 10 * mebibyte);

async function listJavaScriptFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const absolutePath = path.join(directory, entry.name);
      if (entry.isDirectory()) return listJavaScriptFiles(absolutePath);
      return entry.name.endsWith('.js') ? [absolutePath] : [];
    })
  );
  return nested.flat();
}

try {
  const result = spawnSync(
    process.execPath,
    [expoCli, 'export', '--platform', 'web', '--output-dir', outputDirectory],
    {
      cwd: projectRoot,
      env: { ...process.env, EXPO_NO_DOTENV: '1' },
      stdio: 'inherit',
    }
  );
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);

  const files = await listJavaScriptFiles(outputDirectory);
  const sizes = await Promise.all(
    files.map(async (file) => ({
      file: path.relative(outputDirectory, file).replaceAll('\\', '/'),
      bytes: (await stat(file)).size,
    }))
  );
  sizes.sort((left, right) => right.bytes - left.bytes);
  const entry = sizes.find(({ file }) => /(^|\/)entry-[^/]+\.js$/.test(file));
  const totalBytes = sizes.reduce((total, current) => total + current.bytes, 0);
  const report = {
    generatedAt: new Date().toISOString(),
    entryBytes: entry?.bytes ?? null,
    entryBudget,
    totalBytes,
    totalBudget,
    chunks: sizes,
  };
  const reportsDirectory = path.join(projectRoot, 'reports');
  await mkdir(reportsDirectory, { recursive: true });
  await writeFile(
    path.join(reportsDirectory, 'web-bundle.json'),
    `${JSON.stringify(report, null, 2)}\n`,
    'utf8'
  );
  console.log(
    `Bundle web: entrada ${entry?.bytes ?? 'nao encontrada'} bytes; total JS ${totalBytes} bytes.`
  );
  if (!entry || entry.bytes > entryBudget || totalBytes > totalBudget) {
    throw new Error(
      `Orcamento de bundle excedido (entrada <= ${entryBudget}, total <= ${totalBudget}).`
    );
  }
} finally {
  await rm(outputDirectory, { recursive: true, force: true });
}
