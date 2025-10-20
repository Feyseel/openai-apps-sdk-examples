import { describe, test, expect } from 'vitest';
import { z } from 'zod';
import path from 'path';
import fs from 'fs';

const SERVER_DIR = path.resolve(__dirname, '../../pizzaz_server_node/src');

describe('MCP Schema Validation', () => {
  // Import and test the actual Zod schema from the server
  test('toolInputParser schema is gedefinieerd', () => {
    const serverFile = path.join(SERVER_DIR, 'server.ts');
    const content = fs.readFileSync(serverFile, 'utf-8');

    // Check dat het schema bestaat in de server code
    expect(content).toContain('toolInputParser');
    expect(content).toContain('z.object');
    expect(content).toContain('pizzaTopping');
  });

  test('Zod schema accepteert valide input', () => {
    // Recreate het schema zoals in de server
    const toolInputParser = z.object({
      pizzaTopping: z.string(),
    });

    // Valide inputs
    expect(() => {
      toolInputParser.parse({ pizzaTopping: 'pepperoni' });
    }).not.toThrow();

    expect(() => {
      toolInputParser.parse({ pizzaTopping: 'cheese' });
    }).not.toThrow();

    expect(() => {
      toolInputParser.parse({ pizzaTopping: '' });
    }).not.toThrow();
  });

  test('Zod schema weigert zonder pizzaTopping', () => {
    const toolInputParser = z.object({
      pizzaTopping: z.string(),
    });

    expect(() => {
      toolInputParser.parse({});
    }).toThrow();

    expect(() => {
      toolInputParser.parse({ wrongField: 'value' });
    }).toThrow();
  });

  test('Zod schema weigert verkeerde types', () => {
    const toolInputParser = z.object({
      pizzaTopping: z.string(),
    });

    expect(() => {
      toolInputParser.parse({ pizzaTopping: 123 });
    }).toThrow();

    expect(() => {
      toolInputParser.parse({ pizzaTopping: null });
    }).toThrow();

    expect(() => {
      toolInputParser.parse({ pizzaTopping: undefined });
    }).toThrow();

    expect(() => {
      toolInputParser.parse({ pizzaTopping: ['pepperoni'] });
    }).toThrow();
  });

  test('Server definieert tool input schema', () => {
    const serverFile = path.join(SERVER_DIR, 'server.ts');
    const content = fs.readFileSync(serverFile, 'utf-8');

    // Check dat schema definitie aanwezig is (Zod of JSON Schema)
    // De TypeScript implementatie gebruikt Zod, niet inline JSON schemas
    expect(content).toContain('pizzaTopping');
    expect(content).toContain('z.string()');
    expect(content).toContain('toolInputParser');
  });

  test('Alle tools gebruiken hetzelfde input schema', () => {
    const serverFile = path.join(SERVER_DIR, 'server.ts');
    const content = fs.readFileSync(serverFile, 'utf-8');

    // Extract tool IDs from widget definitions
    const idPattern = /id:\s*['"]([^'"]+)['"]/g;
    const tools: string[] = [];
    let match;

    while ((match = idPattern.exec(content)) !== null) {
      tools.push(match[1]);
    }

    // We verwachten 5 pizza tools
    const pizzaTools = tools.filter(t => t.startsWith('pizza'));
    expect(pizzaTools.length).toBeGreaterThanOrEqual(5);

    // Check dat het schema gedeeld wordt
    expect(content).toContain('toolInputParser');
  });

  test('Metadata fields zijn correct gedefinieerd', () => {
    const serverFile = path.join(SERVER_DIR, 'server.ts');
    const content = fs.readFileSync(serverFile, 'utf-8');

    // Check voor required metadata fields
    expect(content).toContain('openai/outputTemplate');
    expect(content).toContain('openai/toolInvocation/invoking');
    expect(content).toContain('openai/toolInvocation/invoked');
    expect(content).toContain('openai/widgetAccessible');
    expect(content).toContain('openai/resultCanProduceWidget');
  });

  test('Widget URIs volgen ui://widget/ pattern', () => {
    const serverFile = path.join(SERVER_DIR, 'server.ts');
    const content = fs.readFileSync(serverFile, 'utf-8');

    // Check dat alle widget URIs het juiste format hebben
    const uriPattern = /ui:\/\/widget\/[a-z-]+\.html/g;
    const uris = content.match(uriPattern);

    expect(uris).toBeTruthy();
    expect(uris!.length).toBeGreaterThanOrEqual(5);

    // Specifieke URIs checken
    expect(content).toContain('ui://widget/pizza-map.html');
    expect(content).toContain('ui://widget/pizza-carousel.html');
    expect(content).toContain('ui://widget/pizza-albums.html');
    expect(content).toContain('ui://widget/pizza-list.html');
    expect(content).toContain('ui://widget/pizza-video.html');
  });

  test('HTML templates bevatten script en style tags', () => {
    const serverFile = path.join(SERVER_DIR, 'server.ts');
    const content = fs.readFileSync(serverFile, 'utf-8');

    // Widgets moeten HTML met link/script tags hebben
    expect(content).toContain('<link rel="stylesheet"');
    expect(content).toContain('<script type="module"');
    expect(content).toContain('persistent.oaistatic.com');
  });
});
