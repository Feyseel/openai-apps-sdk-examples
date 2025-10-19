import { describe, test, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

const PROJECT_ROOT = path.resolve(__dirname, '../..');

describe('TypeScript Configuration Validation', () => {
  test('alle tsconfig bestanden zijn valide JSON', () => {
    const tsconfigFiles = [
      'tsconfig.json',
      'tsconfig.app.json',
      'tsconfig.node.json',
    ];

    tsconfigFiles.forEach((file) => {
      const filePath = path.join(PROJECT_ROOT, file);

      if (!fs.existsSync(filePath)) {
        throw new Error(`${file} niet gevonden`);
      }

      const content = fs.readFileSync(filePath, 'utf-8');

      // Remove comments (JSON with comments is not valid JSON)
      const cleanContent = content.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');

      expect(() => {
        JSON.parse(cleanContent);
      }).not.toThrow();
    });
  });

  test('project references zijn correct', () => {
    const rootConfig = JSON.parse(
      fs.readFileSync(
        path.join(PROJECT_ROOT, 'tsconfig.json'),
        'utf-8'
      ).replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '')
    );

    // Root config moet references hebben
    expect(rootConfig.references).toBeDefined();
    expect(Array.isArray(rootConfig.references)).toBe(true);

    // Check dat referenced configs bestaan
    rootConfig.references.forEach((ref: any) => {
      const refPath = path.join(PROJECT_ROOT, ref.path);
      expect(fs.existsSync(refPath)).toBe(true);
    });
  });

  test('strict mode is enabled in alle configs', () => {
    const tsconfigFiles = [
      'tsconfig.app.json',
      'tsconfig.node.json',
    ];

    tsconfigFiles.forEach((file) => {
      const filePath = path.join(PROJECT_ROOT, file);

      if (!fs.existsSync(filePath)) return;

      const content = fs.readFileSync(filePath, 'utf-8');
      const cleanContent = content.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
      const config = JSON.parse(cleanContent);

      expect(
        config.compilerOptions?.strict,
        `${file} moet strict: true hebben`
      ).toBe(true);
    });
  });

  test('target is ES2022 in alle configs', () => {
    const tsconfigFiles = [
      'tsconfig.app.json',
      'tsconfig.node.json',
    ];

    tsconfigFiles.forEach((file) => {
      const filePath = path.join(PROJECT_ROOT, file);

      if (!fs.existsSync(filePath)) return;

      const content = fs.readFileSync(filePath, 'utf-8');
      const cleanContent = content.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
      const config = JSON.parse(cleanContent);

      const target = config.compilerOptions?.target;

      expect(
        target,
        `${file} moet target hebben`
      ).toBeDefined();

      // ES2022 or higher
      expect(
        ['ES2022', 'ES2023', 'ESNext'].includes(target),
        `${file} target moet ES2022 of hoger zijn, maar is ${target}`
      ).toBe(true);
    });
  });

  test('module resolution is correct', () => {
    const appConfig = JSON.parse(
      fs.readFileSync(
        path.join(PROJECT_ROOT, 'tsconfig.app.json'),
        'utf-8'
      ).replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '')
    );

    // Voor Vite moet moduleResolution bundler zijn
    expect(
      appConfig.compilerOptions.moduleResolution,
      'moduleResolution moet "bundler" zijn voor Vite'
    ).toBe('bundler');

    // Module moet ESNext of NodeNext zijn
    expect(
      ['ESNext', 'NodeNext'].includes(appConfig.compilerOptions.module)
    ).toBe(true);
  });

  test('JSX configuratie is correct', () => {
    const appConfig = JSON.parse(
      fs.readFileSync(
        path.join(PROJECT_ROOT, 'tsconfig.app.json'),
        'utf-8'
      ).replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '')
    );

    // Voor React 19 automatisch JSX
    expect(appConfig.compilerOptions.jsx).toBe('react-jsx');

    // jsxImportSource moet react zijn
    expect(appConfig.compilerOptions.jsxImportSource).toBe('react');
  });

  test('include patterns zijn correct', () => {
    const appConfig = JSON.parse(
      fs.readFileSync(
        path.join(PROJECT_ROOT, 'tsconfig.app.json'),
        'utf-8'
      ).replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '')
    );

    expect(appConfig.include).toBeDefined();
    expect(Array.isArray(appConfig.include)).toBe(true);

    // Moet src/** includeren
    const includesSrc = appConfig.include.some((pattern: string) =>
      pattern.includes('src')
    );
    expect(includesSrc).toBe(true);
  });

  test('exclude patterns zijn correct', () => {
    const configs = [
      'tsconfig.app.json',
      'tsconfig.node.json',
    ];

    configs.forEach((file) => {
      const filePath = path.join(PROJECT_ROOT, file);
      if (!fs.existsSync(filePath)) return;

      const content = fs.readFileSync(filePath, 'utf-8');
      const cleanContent = content.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
      const config = JSON.parse(cleanContent);

      if (config.exclude) {
        expect(Array.isArray(config.exclude)).toBe(true);

        // node_modules moet excluded zijn
        const excludesNodeModules = config.exclude.some((pattern: string) =>
          pattern.includes('node_modules')
        );
        expect(excludesNodeModules).toBe(true);
      }
    });
  });

  test('strict flags zijn consistent', () => {
    const appConfig = JSON.parse(
      fs.readFileSync(
        path.join(PROJECT_ROOT, 'tsconfig.app.json'),
        'utf-8'
      ).replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '')
    );

    const opts = appConfig.compilerOptions;

    // Strict mode impliceert deze flags, maar ze kunnen ook expliciet staan
    if (opts.strict) {
      // Als strict true is, verwachten we geen conflicterende settings
      if (opts.strictNullChecks !== undefined) {
        expect(opts.strictNullChecks).toBe(true);
      }
      if (opts.strictFunctionTypes !== undefined) {
        expect(opts.strictFunctionTypes).toBe(true);
      }
    }
  });

  test('lib array bevat correcte types', () => {
    const appConfig = JSON.parse(
      fs.readFileSync(
        path.join(PROJECT_ROOT, 'tsconfig.app.json'),
        'utf-8'
      ).replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '')
    );

    if (appConfig.compilerOptions.lib) {
      const libs = appConfig.compilerOptions.lib;

      // Voor browser widgets
      expect(
        libs.some((lib: string) => lib.toLowerCase().includes('dom'))
      ).toBe(true);

      // Voor ES2022 features
      expect(
        libs.some((lib: string) =>
          lib.toLowerCase().includes('es2022') ||
          lib.toLowerCase().includes('esnext')
        )
      ).toBe(true);
    }
  });

  test('paths zijn correct geconfigureerd', () => {
    const appConfig = JSON.parse(
      fs.readFileSync(
        path.join(PROJECT_ROOT, 'tsconfig.app.json'),
        'utf-8'
      ).replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '')
    );

    if (appConfig.compilerOptions.paths) {
      // Als paths gebruikt wordt, moet baseUrl gezet zijn
      expect(appConfig.compilerOptions.baseUrl).toBeDefined();
    }
  });
});
