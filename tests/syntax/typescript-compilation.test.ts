import { describe, test, expect } from 'vitest';
import { exec as execCallback } from 'child_process';
import { promisify } from 'util';

const exec = promisify(execCallback);

describe('TypeScript Compilation', () => {
  test('tsc -b slaagt zonder errors', async () => {
    try {
      const { stdout, stderr } = await exec('pnpm run tsc');

      // TypeScript errors bevatten meestal "error TS"
      const hasErrors = stderr.includes('error TS') ||
                       stdout.includes('error TS');

      if (hasErrors) {
        console.error('TypeScript compilation errors:');
        console.error(stdout);
        console.error(stderr);
      }

      expect(hasErrors).toBe(false);
    } catch (error: any) {
      // Als tsc faalt, gooi de error met details
      console.error('tsc failed with:');
      console.error(error.stdout);
      console.error(error.stderr);

      throw new Error(
        `TypeScript compilation failed:\n${error.stdout}\n${error.stderr}`
      );
    }
  }, 60000);

  test('tsc:app slaagt (widgets)', async () => {
    try {
      const { stdout, stderr } = await exec('pnpm run tsc:app');

      const hasErrors = stderr.includes('error TS') ||
                       stdout.includes('error TS');

      if (hasErrors) {
        console.error('TypeScript compilation errors in app:');
        console.error(stdout);
        console.error(stderr);
      }

      expect(hasErrors).toBe(false);
    } catch (error: any) {
      console.error('tsc:app failed with:');
      console.error(error.stdout);
      console.error(error.stderr);

      throw new Error(
        `App TypeScript compilation failed:\n${error.stdout}\n${error.stderr}`
      );
    }
  }, 60000);

  test('tsc:node slaagt (build scripts)', async () => {
    try {
      const { stdout, stderr } = await exec('pnpm run tsc:node');

      const hasErrors = stderr.includes('error TS') ||
                       stdout.includes('error TS');

      if (hasErrors) {
        console.error('TypeScript compilation errors in node scripts:');
        console.error(stdout);
        console.error(stderr);
      }

      expect(hasErrors).toBe(false);
    } catch (error: any) {
      console.error('tsc:node failed with:');
      console.error(error.stdout);
      console.error(error.stderr);

      throw new Error(
        `Node TypeScript compilation failed:\n${error.stdout}\n${error.stderr}`
      );
    }
  }, 60000);

  test('geen type errors in MCP server', async () => {
    try {
      const { stdout, stderr } = await exec(
        'cd pizzaz_server_node && pnpm exec tsc --noEmit'
      );

      const hasErrors = stderr.includes('error TS') ||
                       stdout.includes('error TS');

      if (hasErrors) {
        console.error('TypeScript errors in MCP server:');
        console.error(stdout);
        console.error(stderr);
      }

      expect(hasErrors).toBe(false);
    } catch (error: any) {
      // Als de command zelf faalt (niet gevonden), skip deze test
      if (error.message.includes('ENOENT') ||
          error.stderr?.includes('not found')) {
        console.warn('Skipping MCP server TypeScript check - server not configured');
        return;
      }

      console.error('MCP server tsc failed with:');
      console.error(error.stdout);
      console.error(error.stderr);

      throw new Error(
        `MCP server TypeScript compilation failed:\n${error.stdout}\n${error.stderr}`
      );
    }
  }, 60000);
});
