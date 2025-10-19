import { describe, test, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import fg from 'fast-glob';

const PROJECT_ROOT = path.resolve(__dirname, '../..');

describe('Project Structure Compliance', () => {
  test('alle widgets moeten in src/ staan', () => {
    // Check dat er geen widget folders in root staan
    const rootDirs = fs
      .readdirSync(PROJECT_ROOT, { withFileTypes: true })
      .filter((dirent) => dirent.isDirectory())
      .map((dirent) => dirent.name)
      .filter((name) => !name.startsWith('.') && name !== 'node_modules');

    // Widget folders mogen alleen in src/ staan, niet in root
    const invalidWidgetDirs = rootDirs.filter((dir) => {
      const hasIndexFile = fs.existsSync(
        path.join(PROJECT_ROOT, dir, 'index.jsx')
      ) || fs.existsSync(
        path.join(PROJECT_ROOT, dir, 'index.tsx')
      );

      // Als het een server of config dir is, is het OK
      const isServerOrConfig = dir.includes('server') ||
                               dir === 'tests' ||
                               dir === 'assets' ||
                               dir === 'dist' ||
                               dir === 'build' ||
                               dir === 'src';

      return hasIndexFile && !isServerOrConfig;
    });

    expect(invalidWidgetDirs).toEqual([]);
  });

  test('elke widget moet index.{jsx,tsx} hebben', () => {
    const srcDir = path.join(PROJECT_ROOT, 'src');

    if (!fs.existsSync(srcDir)) {
      throw new Error('src/ directory niet gevonden');
    }

    const widgetDirs = fs
      .readdirSync(srcDir, { withFileTypes: true })
      .filter((dirent) => dirent.isDirectory())
      .filter((dirent) => dirent.name !== 'utils') // utils is geen widget folder
      .map((dirent) => dirent.name);

    const widgetsWithoutEntry: string[] = [];

    widgetDirs.forEach((widget) => {
      const hasIndexJsx = fs.existsSync(
        path.join(srcDir, widget, 'index.jsx')
      );
      const hasIndexTsx = fs.existsSync(
        path.join(srcDir, widget, 'index.tsx')
      );

      if (!hasIndexJsx && !hasIndexTsx) {
        widgetsWithoutEntry.push(widget);
      }
    });

    // Lege directories zijn OK (geplande widgets)
    // Alleen rapporteren als er files zijn maar geen entry point
    const invalidWidgets = widgetsWithoutEntry.filter((widget) => {
      const widgetPath = path.join(srcDir, widget);
      const files = fs.readdirSync(widgetPath);
      return files.length > 0;
    });

    expect(invalidWidgets).toEqual([]);
  });

  test('shared utilities moeten in src/*.ts staan (niet in widget folders)', () => {
    const srcDir = path.join(PROJECT_ROOT, 'src');

    // Utilities die we verwachten in src root
    const expectedUtilities = [
      'types.ts',
      'use-openai-global.ts',
      'use-widget-props.ts',
      'use-widget-state.ts',
      'use-display-mode.ts',
      'use-max-height.ts',
      'media-queries.ts',
    ];

    expectedUtilities.forEach((util) => {
      const utilPath = path.join(srcDir, util);
      expect(
        fs.existsSync(utilPath),
        `${util} moet in src/ root staan`
      ).toBe(true);
    });

    // Check dat utilities niet in widget folders zitten
    const widgetDirs = fs
      .readdirSync(srcDir, { withFileTypes: true })
      .filter((dirent) => dirent.isDirectory())
      .map((dirent) => dirent.name);

    const violatingFiles: string[] = [];

    widgetDirs.forEach((widget) => {
      const widgetPath = path.join(srcDir, widget);
      const files = fs.readdirSync(widgetPath);

      // Check voor gebruik van "use-" prefix in widget folders
      const suspiciousFiles = files.filter((file) =>
        file.startsWith('use-') && file.endsWith('.ts')
      );

      if (suspiciousFiles.length > 0) {
        violatingFiles.push(
          ...suspiciousFiles.map((f) => `${widget}/${f}`)
        );
      }
    });

    expect(violatingFiles).toEqual([]);
  });

  test('MCP servers moeten *_server_* pattern volgen', () => {
    const serverDirs = fs
      .readdirSync(PROJECT_ROOT, { withFileTypes: true })
      .filter((dirent) => dirent.isDirectory())
      .filter((dirent) => {
        const name = dirent.name;
        // Check of het een server directory is
        return (name.includes('server') || name.includes('mcp')) &&
               !name.includes('node_modules');
      })
      .map((dirent) => dirent.name);

    // Alle server directories moeten het pattern volgen: *_server_*
    const invalidServerDirs = serverDirs.filter((name) => {
      return !name.match(/^[a-z0-9-]+_server_[a-z0-9-]+$/);
    });

    expect(invalidServerDirs).toEqual([]);
  });

  test('build output gaat naar assets/', () => {
    const assetsDir = path.join(PROJECT_ROOT, 'assets');

    // Assets dir moet bestaan na build
    // (Dit is een soft check - we forceren geen build in tests)
    if (fs.existsSync(assetsDir)) {
      const files = fs.readdirSync(assetsDir);

      // Als assets bestaat, moet het .html, .js, .css files bevatten
      const hasHtml = files.some((f) => f.endsWith('.html'));
      const hasJs = files.some((f) => f.endsWith('.js'));
      const hasCss = files.some((f) => f.endsWith('.css'));

      if (files.length > 0) {
        expect(hasHtml).toBe(true);
        expect(hasJs).toBe(true);
        expect(hasCss).toBe(true);
      }
    }
  });

  test('geen compiled output in src/', () => {
    const srcFiles = fg.sync('src/**/*.{js,jsx}', {
      cwd: PROJECT_ROOT,
      absolute: true,
    });

    // Check of er .js/.jsx files zijn met corresponding .ts/.tsx files
    const suspiciousFiles = srcFiles.filter((jsFile) => {
      const tsFile = jsFile.replace(/\.jsx?$/, '.ts');
      const tsxFile = jsFile.replace(/\.jsx?$/, '.tsx');

      // Als er een .ts of .tsx file bestaat, is de .js file waarschijnlijk compiled
      return fs.existsSync(tsFile) || fs.existsSync(tsxFile);
    });

    expect(suspiciousFiles).toEqual([]);
  });

  test('package.json heeft correcte structure', () => {
    const pkgPath = path.join(PROJECT_ROOT, 'package.json');
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));

    // Moet essentiële scripts hebben
    expect(pkg.scripts).toHaveProperty('build');
    expect(pkg.scripts).toHaveProperty('dev');
    expect(pkg.scripts).toHaveProperty('tsc');

    // Moet essentiële dependencies hebben
    expect(pkg.dependencies).toHaveProperty('react');
    expect(pkg.dependencies).toHaveProperty('react-dom');

    // Moet essentiële devDependencies hebben
    expect(pkg.devDependencies).toHaveProperty('vite');
    expect(pkg.devDependencies).toHaveProperty('typescript');
    expect(pkg.devDependencies).toHaveProperty('vitest');
  });

  test('test directory structure is correct', () => {
    const testDir = path.join(PROJECT_ROOT, 'tests');
    expect(fs.existsSync(testDir)).toBe(true);

    // Verwachte test subdirectories
    const expectedDirs = [
      'architecture',
      'syntax',
      'mcp',
      'widgets',
      'build',
      'utils',
    ];

    expectedDirs.forEach((dir) => {
      const dirPath = path.join(testDir, dir);
      expect(
        fs.existsSync(dirPath),
        `tests/${dir} moet bestaan`
      ).toBe(true);
    });
  });
});
