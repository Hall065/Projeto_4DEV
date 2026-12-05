import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const roots = ['app', 'src'];
const standaloneFiles = ['app.config.js', 'app.json', 'babel.config.js', 'metro.config.js'];
const supportedExtensions = new Set(['.js', '.jsx', '.json', '.ts', '.tsx']);
const forbidden = [
  /EXPO_PUBLIC_CLOUDINARY/i,
  /CLOUDINARY_API_SECRET/i,
  /SUPABASE_SERVICE_ROLE_KEY/i,
  /\bsb_secret_[a-z0-9_-]+/i,
  /\bservice_role\b/i,
];

async function listFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) => {
      const absolutePath = path.join(directory, entry.name);
      return entry.isDirectory() ? listFiles(absolutePath) : [absolutePath];
    })
  );
  return nested.flat();
}

const files = [
  ...(await Promise.all(roots.map((root) => listFiles(path.join(projectRoot, root))))).flat(),
  ...standaloneFiles.map((file) => path.join(projectRoot, file)),
].filter((file) => supportedExtensions.has(path.extname(file)));

const violations = [];
for (const file of files) {
  const content = await readFile(file, 'utf8');
  for (const pattern of forbidden) {
    if (pattern.test(content)) {
      violations.push(`${path.relative(projectRoot, file)}: ${pattern}`);
    }
  }
}

if (violations.length > 0) {
  throw new Error(`Possivel segredo ou nome privado no bundle cliente:\n${violations.join('\n')}`);
}

console.log(`Bundle cliente verificado: ${files.length} arquivos sem marcadores de segredo proibidos.`);
