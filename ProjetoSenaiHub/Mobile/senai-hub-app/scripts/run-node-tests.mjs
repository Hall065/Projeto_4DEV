import { spawnSync } from 'node:child_process';
import { mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const testsDirectory = path.join(projectRoot, 'tests');
const options = new Set(process.argv.slice(2));
const testFiles = (await readdir(testsDirectory))
  .filter((file) => file.endsWith('.test.mjs'))
  .sort()
  .map((file) => path.join('tests', file));

if (testFiles.length === 0) throw new Error('Nenhum teste Node foi encontrado.');

const args = [
  '--disable-warning=MODULE_TYPELESS_PACKAGE_JSON',
  '--experimental-strip-types',
];

const childEnvironment = { ...process.env };
if (options.has('--coverage')) {
  const coverageDirectory = path.join(projectRoot, 'reports', 'coverage');
  await mkdir(coverageDirectory, { recursive: true });
  childEnvironment.NODE_V8_COVERAGE = coverageDirectory;
  args.push('--experimental-test-coverage');
}
if (options.has('--junit')) {
  await mkdir(path.join(projectRoot, 'reports'), { recursive: true });
  args.push(
    '--test-reporter=junit',
    '--test-reporter-destination=reports/junit.xml'
  );
}

args.push('--test', ...testFiles);
const result = spawnSync(process.execPath, args, {
  cwd: projectRoot,
  env: childEnvironment,
  stdio: 'inherit',
});

if (result.error) throw result.error;
process.exit(result.status ?? 1);
