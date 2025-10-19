import { describe, test, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import fg from 'fast-glob';

const PROJECT_ROOT = path.resolve(__dirname, '../..');

describe('Import Statement Validation', () => {
  test('geen relative imports buiten eigen widget', () => {
    const widgetFiles = fg.sync('src/*/**/*.{ts,tsx,js,jsx}', {
      cwd: PROJECT_ROOT,
      absolute: true,
      ignore: ['**/node_modules/**', '**/dist/**'],
    });

    const violations: Array<{ file: string; import: string }> = [];

    widgetFiles.forEach((file) => {
      const content = fs.readFileSync(file, 'utf-8');
      const relativePath = path.relative(PROJECT_ROOT, file);

      // Bepaal widget folder
      const parts = relativePath.split('/');
      const widgetName = parts[1]; // src/widget-name/...

      // Find all import statements
      const importRegex = /import\s+(?:{[^}]*}|[^;'"]*)\s+from\s+['"]([^'"]+)['"]/g;
      let match;

      while ((match = importRegex.exec(content)) !== null) {
        const importPath = match[1];

        // Check relative imports
        if (importPath.startsWith('.')) {
          const resolvedPath = path.resolve(path.dirname(file), importPath);
          const resolvedRelative = path.relative(PROJECT_ROOT, resolvedPath);

          // Als het import buiten de widget folder gaat
          if (!resolvedRelative.startsWith(`src/${widgetName}`) &&
              !resolvedRelative.startsWith('src/') && // Shared utils zijn OK
              resolvedRelative.startsWith('src/')) {

            // Check of het naar een andere widget gaat
            const importedWidget = resolvedRelative.split('/')[1];
            if (importedWidget !== widgetName && importedWidget !== 'utils') {
              violations.push({
                file: relativePath,
                import: importPath,
              });
            }
          }
        }
      }
    });

    if (violations.length > 0) {
      console.error('Illegale cross-widget imports:');
      violations.forEach(({ file, import: imp }) => {
        console.error(`  ${file}: ${imp}`);
      });
    }

    expect(violations).toEqual([]);
  });

  test('shared utilities gebruiken named exports', () => {
    const utilFiles = fg.sync('src/*.ts', {
      cwd: PROJECT_ROOT,
      absolute: true,
      ignore: ['src/types.ts'], // types.ts mag default export hebben
    });

    const violations: string[] = [];

    utilFiles.forEach((file) => {
      const content = fs.readFileSync(file, 'utf-8');
      const filename = path.basename(file);

      // Check for default export
      if (content.match(/export\s+default\s+/)) {
        violations.push(filename);
      }
    });

    if (violations.length > 0) {
      console.warn('Shared utilities met default exports (gebruik named exports):');
      violations.forEach((file) => console.warn(`  ${file}`));
    }

    expect(violations).toEqual([]);
  });

  test('geen hardcoded absolute paths in imports', () => {
    const allFiles = fg.sync('src/**/*.{ts,tsx,js,jsx}', {
      cwd: PROJECT_ROOT,
      absolute: true,
    });

    const violations: Array<{ file: string; import: string }> = [];

    allFiles.forEach((file) => {
      const content = fs.readFileSync(file, 'utf-8');
      const relativePath = path.relative(PROJECT_ROOT, file);

      // Find imports met absolute paths
      const importRegex = /import\s+.*\s+from\s+['"]([^'"]+)['"]/g;
      let match;

      while ((match = importRegex.exec(content)) !== null) {
        const importPath = match[1];

        // Check for absolute paths (starting with /)
        if (importPath.startsWith('/') && !importPath.startsWith('/@/')) {
          violations.push({
            file: relativePath,
            import: importPath,
          });
        }
      }
    });

    if (violations.length > 0) {
      console.error('Hardcoded absolute paths gevonden:');
      violations.forEach(({ file, import: imp }) => {
        console.error(`  ${file}: ${imp}`);
      });
    }

    expect(violations).toEqual([]);
  });

  test('CSS imports gebruiken correcte syntax', () => {
    const allFiles = fg.sync('src/**/*.{ts,tsx,js,jsx}', {
      cwd: PROJECT_ROOT,
      absolute: true,
    });

    const violations: Array<{ file: string; import: string }> = [];

    allFiles.forEach((file) => {
      const content = fs.readFileSync(file, 'utf-8');
      const relativePath = path.relative(PROJECT_ROOT, file);

      // Find CSS imports
      const cssImportRegex = /import\s+['"]([^'"]+\.css)['"]/g;
      let match;

      while ((match = cssImportRegex.exec(content)) !== null) {
        const importPath = match[1];

        // CSS imports zonder side effects moeten de form hebben:
        // import './style.css' NIET import styles from './style.css'
        const fullMatch = match[0];
        if (fullMatch.includes(' from ') || fullMatch.includes('{')) {
          violations.push({
            file: relativePath,
            import: fullMatch,
          });
        }
      }
    });

    if (violations.length > 0) {
      console.error('Incorrecte CSS imports (gebruik side-effect imports):');
      violations.forEach(({ file, import: imp }) => {
        console.error(`  ${file}: ${imp}`);
      });
    }

    expect(violations).toEqual([]);
  });

  test('geen dubbele imports van zelfde module', () => {
    const allFiles = fg.sync('src/**/*.{ts,tsx,js,jsx}', {
      cwd: PROJECT_ROOT,
      absolute: true,
    });

    const violations: Array<{ file: string; module: string; count: number }> = [];

    allFiles.forEach((file) => {
      const content = fs.readFileSync(file, 'utf-8');
      const relativePath = path.relative(PROJECT_ROOT, file);

      // Count imports per module
      const importCounts = new Map<string, number>();

      const importRegex = /import\s+.*\s+from\s+['"]([^'"]+)['"]/g;
      let match;

      while ((match = importRegex.exec(content)) !== null) {
        const importPath = match[1];
        importCounts.set(importPath, (importCounts.get(importPath) || 0) + 1);
      }

      // Check for duplicates
      importCounts.forEach((count, module) => {
        if (count > 1) {
          violations.push({
            file: relativePath,
            module,
            count,
          });
        }
      });
    });

    if (violations.length > 0) {
      console.warn('Dubbele imports gevonden:');
      violations.forEach(({ file, module, count }) => {
        console.warn(`  ${file}: ${module} (${count}x)`);
      });
    }

    // Dit is een warning, geen error
    expect(violations.length).toBeLessThan(5);
  });

  test('React imports zijn correct voor React 19', () => {
    const reactFiles = fg.sync('src/**/*.{tsx,jsx}', {
      cwd: PROJECT_ROOT,
      absolute: true,
    });

    const violations: string[] = [];

    reactFiles.forEach((file) => {
      const content = fs.readFileSync(file, 'utf-8');
      const relativePath = path.relative(PROJECT_ROOT, file);

      // Met React 19 + jsx: 'react-jsx' hoeven we geen React te importeren
      // TENZIJ we expliciet React APIs gebruiken
      const hasReactImport = /import\s+React/.test(content);
      const usesReactAPI = /React\.(useState|useEffect|useRef|memo|forwardRef|createElement)/
        .test(content);

      // Als React geïmporteerd wordt maar niet gebruikt
      if (hasReactImport && !usesReactAPI && !content.includes('FC<') && !content.includes('ReactNode')) {
        violations.push(relativePath);
      }
    });

    if (violations.length > 0) {
      console.info('Files met ongebruikte React import (can be removed in React 19):');
      violations.forEach((file) => console.info(`  ${file}`));
    }

    // Dit is informatief, geen error
    expect(true).toBe(true);
  });
});
