import { describe, test, expect } from 'vitest';
import madge from 'madge';
import path from 'path';
import fs from 'fs';
import fg from 'fast-glob';

const PROJECT_ROOT = path.resolve(__dirname, '../..');

describe('Dependency Graph Validation', () => {
  test('geen circulaire dependencies in src/', async () => {
    const result = await madge(path.join(PROJECT_ROOT, 'src'), {
      fileExtensions: ['ts', 'tsx', 'js', 'jsx'],
      tsConfig: path.join(PROJECT_ROOT, 'tsconfig.app.json'),
    });

    const circular = result.circular();

    if (circular.length > 0) {
      console.error('Circulaire dependencies gevonden:');
      circular.forEach((cycle) => {
        console.error('  -', cycle.join(' -> '));
      });
    }

    expect(circular).toEqual([]);
  }, 30000);

  test('widgets mogen alleen shared utils importeren', () => {
    const srcDir = path.join(PROJECT_ROOT, 'src');

    const widgetFiles = fg.sync('src/*/!(index).{ts,tsx,js,jsx}', {
      cwd: PROJECT_ROOT,
      absolute: true,
      ignore: ['src/utils/**'],
    });

    const violations: string[] = [];

    widgetFiles.forEach((file) => {
      const content = fs.readFileSync(file, 'utf-8');
      const relativePath = path.relative(PROJECT_ROOT, file);

      // Extract widget name (first directory in src/*)
      const widgetName = relativePath.split('/')[1];

      // Check voor imports van andere widgets
      const importRegex = /import\s+.*\s+from\s+['"](\.\.\/[^'"]+)['"]/g;
      let match;

      while ((match = importRegex.exec(content)) !== null) {
        const importPath = match[1];

        // Als import naar shared utility gaat (../use-*, ../types, etc zonder slash), is het OK
        // TypeScript laat .ts extensies weg in imports
        if (importPath.match(/^\.\.\/[^/]+$/)) {
          continue; // Dit is een shared utility import (../use-openai-global, ../types, etc)
        }

        // Als import naar utils/ folder gaat, is het OK
        if (importPath.startsWith('../utils/')) {
          continue;
        }

        // Als import naar andere widget folder gaat (bevat slash na ../)
        if (importPath.startsWith('../') && importPath.split('/').length > 2) {
          const importedWidget = importPath.split('/')[1];

          if (importedWidget !== widgetName && importedWidget !== 'utils') {
            violations.push(
              `${relativePath} importeert van andere widget: ${importPath}`
            );
          }
        }
      }
    });

    expect(violations).toEqual([]);
  });

  test('MCP servers mogen geen widget code importeren', () => {
    const serverDirs = fg.sync('*_server_*/**/*.{ts,js}', {
      cwd: PROJECT_ROOT,
      absolute: true,
      ignore: ['**/node_modules/**'],
    });

    const violations: string[] = [];

    serverDirs.forEach((file) => {
      const content = fs.readFileSync(file, 'utf-8');
      const relativePath = path.relative(PROJECT_ROOT, file);

      // Check voor imports van src/
      const srcImportRegex = /import\s+.*\s+from\s+['"].*\/src\//g;

      if (srcImportRegex.test(content)) {
        violations.push(
          `${relativePath} importeert van src/ (verboden)`
        );
      }
    });

    expect(violations).toEqual([]);
  });

  test('build scripts mogen geen src/ code importeren', () => {
    const buildScripts = [
      'build-all.mts',
      'dev-all.mts',
      'vite.config.mts',
      'vite.host.config.mts',
    ].map((f) => path.join(PROJECT_ROOT, f));

    const violations: string[] = [];

    buildScripts.forEach((file) => {
      if (!fs.existsSync(file)) return;

      const content = fs.readFileSync(file, 'utf-8');
      const filename = path.basename(file);

      // Build scripts mogen alleen type imports hebben van src
      const srcImportRegex = /import\s+(?!type).*\s+from\s+['"]\.\/src\//g;

      if (srcImportRegex.test(content)) {
        violations.push(
          `${filename} importeert runtime code van src/ (alleen types toegestaan)`
        );
      }
    });

    expect(violations).toEqual([]);
  });

  test('dependency tree diepte is redelijk', async () => {
    const result = await madge(path.join(PROJECT_ROOT, 'src'), {
      fileExtensions: ['ts', 'tsx', 'js', 'jsx'],
      tsConfig: path.join(PROJECT_ROOT, 'tsconfig.app.json'),
    });

    const tree = result.obj();

    // Calculate max depth for each file
    const calculateDepth = (file: string, visited = new Set<string>()): number => {
      if (visited.has(file)) return 0;
      visited.add(file);

      const deps = tree[file] || [];
      if (deps.length === 0) return 1;

      const maxDepth = Math.max(...deps.map(dep => calculateDepth(dep, new Set(visited))));
      return maxDepth + 1;
    };

    const depths = Object.keys(tree).map((file) => ({
      file,
      depth: calculateDepth(file),
    }));

    // Max diepte van 10 is redelijk
    const tooDeep = depths.filter((d) => d.depth > 10);

    if (tooDeep.length > 0) {
      console.warn('Files met dependency diepte > 10:');
      tooDeep.forEach(({ file, depth }) => {
        console.warn(`  ${file}: ${depth}`);
      });
    }

    expect(tooDeep.length).toBe(0);
  }, 30000);

  test('geen orphaned modules (ongebruikte files)', async () => {
    const result = await madge(path.join(PROJECT_ROOT, 'src'), {
      fileExtensions: ['ts', 'tsx', 'js', 'jsx'],
      tsConfig: path.join(PROJECT_ROOT, 'tsconfig.app.json'),
    });

    const orphans = result.orphans();

    // Filter out intentional standalone files
    const realOrphans = orphans.filter((file) => {
      // Entry points zijn OK
      if (file.includes('index.')) return false;
      // CSS files zijn OK
      if (file.endsWith('.css')) return false;
      // Type definition files zijn OK
      if (file === 'src/types.ts') return false;

      return true;
    });

    if (realOrphans.length > 0) {
      console.warn('Orphaned modules gevonden (mogelijk ongebruikt):');
      realOrphans.forEach((file) => console.warn(`  ${file}`));
    }

    // Dit is een warning, geen error - orphans kunnen legitiem zijn
    // Shared utilities worden vaak alleen via type imports gebruikt
    expect(realOrphans.length).toBeLessThan(10);
  }, 30000);

  test('shared utilities hebben geen widget dependencies', () => {
    const sharedUtils = fg.sync('src/*.ts', {
      cwd: PROJECT_ROOT,
      absolute: true,
    });

    const violations: string[] = [];

    sharedUtils.forEach((file) => {
      const content = fs.readFileSync(file, 'utf-8');
      const filename = path.basename(file);

      // Check voor imports naar widget folders (./widget-name/...)
      const widgetImportRegex = /import\s+.*\s+from\s+['"]\.\/([\w-]+)\//g;

      let match;
      while ((match = widgetImportRegex.exec(content)) !== null) {
        const importedFolder = match[1];

        // Als het utils folder is, is het OK
        if (importedFolder === 'utils') continue;

        // Anders is het een widget import (niet toegestaan)
        violations.push(
          `${filename} importeert van widget folder: ${importedFolder}`
        );
      }
    });

    expect(violations).toEqual([]);
  });
});
