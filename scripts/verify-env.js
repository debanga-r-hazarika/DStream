import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const requiredPaths = [
  'apps/server',
  'apps/web',
  'packages/shared',
  'docs',
  'scripts',
  'Media',
  '.gitignore',
  'package.json',
  'README.md',
];

console.log('Verifying DStream workspace structure...');

let hasErrors = false;
for (const relPath of requiredPaths) {
  const fullPath = path.join(rootDir, relPath);
  if (fs.existsSync(fullPath)) {
    console.log(`  [OK] ${relPath}`);
  } else {
    console.error(`  [MISSING] ${relPath}`);
    hasErrors = true;
  }
}

if (hasErrors) {
  console.error('\nWorkspace verification failed!');
  process.exit(1);
} else {
  console.log('\nWorkspace verification passed successfully.');
}
