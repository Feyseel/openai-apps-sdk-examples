# Testing Guide

## 🎯 Overzicht

Dit project heeft een uitgebreide test suite die ontworpen is om **AI-gedreven ontwikkeling** te ondersteunen. De tests garanderen dat:

- Architecturale boundaries worden gehandhaafd
- Dependencies correct zijn gestructureerd
- TypeScript configuratie consistent is
- Code quality standaarden worden nageleefd

## 📊 Test Niveau's

### Niveau 1: Architecturale Tests (🔴 KRITIEK)

**Locatie**: `tests/architecture/`

Valideert de fundamentele project structuur en voorkomt architecturale degradatie.

#### Project Structure Tests
- ✅ Alle widgets bevinden zich in `src/`
- ✅ Elke widget heeft een `index.{jsx,tsx}` entry point
- ✅ Shared utilities staan in `src/*.ts`
- ✅ MCP servers volgen `*_server_*` naming pattern
- ✅ Build output gaat naar `assets/`
- ✅ Geen compiled output in `src/`

#### Dependency Graph Tests
- ✅ Geen circulaire dependencies
- ✅ Widgets importeren alleen shared utilities (niet elkaar)
- ✅ MCP servers importeren geen widget code
- ✅ Build scripts importeren geen runtime code
- ✅ Dependency tree diepte < 10 levels
- ✅ Geen orphaned modules (ongebruikte files)

#### TypeScript Config Tests
- ✅ Alle tsconfig files zijn valide JSON
- ✅ Project references zijn correct
- ✅ Strict mode is enabled
- ✅ Target is ES2022+
- ✅ Module resolution is "bundler" voor Vite
- ✅ JSX configuratie is correct (react-jsx)

### Niveau 2: Syntax & Type Safety (🔴 KRITIEK)

**Locatie**: `tests/syntax/`

Garandeert code quality en type veiligheid.

#### TypeScript Compilation Tests
- ✅ `tsc -b` slaagt zonder errors
- ✅ `tsc:app` compileert widgets correct
- ✅ `tsc:node` compileert build scripts correct
- ✅ MCP server TypeScript check slaagt

#### Import Validation Tests
- ✅ Geen cross-widget imports
- ✅ Shared utilities gebruiken named exports
- ✅ Geen hardcoded absolute paths
- ✅ CSS imports gebruiken correcte syntax
- ✅ Geen dubbele imports van zelfde module
- ✅ React imports zijn correct voor React 19

## 🚀 Test Commands

### Snelle Test Commands

```bash
# Run alle tests
pnpm test

# Run tests in watch mode
pnpm test:watch

# Run tests met UI
pnpm test:ui

# Run alle tests eenmalig
pnpm test:run

# Run met coverage
pnpm test:coverage
```

### Specifieke Test Suites

```bash
# Alleen architecturale tests (snel)
pnpm test:architecture

# Alleen syntax tests (langzaam - compileert TypeScript)
pnpm test:syntax
```

### Validatie Commands

```bash
# Type check
pnpm run type-check

# Lint check
pnpm run lint

# Lint fix
pnpm run lint:fix

# Volledige validatie (type + lint + tests)
pnpm run validate
```

## 🔧 Pre-commit Hooks

Bij elke commit worden automatisch de volgende checks uitgevoerd:

1. **Lint-staged**: ESLint op gewijzigde files
2. **Architecture tests**: Snelle structurele validatie
3. **Type check**: TypeScript compilatie check

Dit voorkomt dat ongeteste/ongeldige code wordt gecommit.

### Pre-commit Hook Overslaan (Not Recommended)

```bash
git commit --no-verify -m "message"
```

## 📦 CI/CD Pipeline

GitHub Actions draait automatisch bij push/PR naar `main` of `develop`:

### Jobs

1. **lint-and-type-check**
   - TypeScript compilatie
   - ESLint validatie

2. **architecture-tests**
   - Project structure validatie
   - Dependency graph checks

3. **syntax-tests**
   - TypeScript compilation tests
   - Import validation

4. **unit-tests**
   - Alle unit tests
   - Coverage upload naar Codecov

5. **build-validation**
   - Widget build check
   - Asset verification

6. **mcp-server-check**
   - MCP server type check

## 🧪 Test Infrastructuur

### Vitest Configuratie

- **Environment**: jsdom (browser emulatie)
- **Globals**: Enabled (geen imports nodig)
- **Coverage**: v8 provider
- **Thresholds**:
  - Lines: 80%
  - Functions: 80%
  - Branches: 75%
  - Statements: 80%

### Test Setup

`tests/setup.ts` configureert:

- ✅ Testing Library cleanup
- ✅ `window.openai` mock object
- ✅ `window.webplus` mock
- ✅ Mapbox GL mock
- ✅ IntersectionObserver mock
- ✅ ResizeObserver mock

### ESLint Configuratie

- **Parser**: @typescript-eslint/parser
- **Plugins**: React, React Hooks, Import
- **Rules**:
  - No console warnings
  - No unused vars (error)
  - Import ordering (error)
  - No circular imports (error)

## 📝 Nieuwe Tests Schrijven

### Architecturale Test Template

```typescript
// tests/architecture/my-test.test.ts
import { describe, test, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

const PROJECT_ROOT = path.resolve(__dirname, '../..');

describe('My Architecture Test', () => {
  test('validates project structure rule', () => {
    // Test logic hier
    expect(violations).toEqual([]);
  });
});
```

### Widget Test Template

```typescript
// tests/widgets/my-widget.test.tsx
import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import MyWidget from '@/my-widget';

describe('MyWidget', () => {
  test('renders without crashing', () => {
    render(<MyWidget />);
    expect(screen.getByRole('main')).toBeInTheDocument();
  });
});
```

## 🎨 Code Coverage

Run coverage reports:

```bash
pnpm test:coverage
```

Coverage reports worden gegenereerd in:
- **Text**: Console output
- **HTML**: `coverage/index.html`
- **LCOV**: `coverage/lcov.info`

Open HTML report:

```bash
open coverage/index.html
```

## 🔍 Debugging Tests

### Vitest UI

```bash
pnpm test:ui
```

Dit opent een browser interface met:
- Test results visualization
- File filtering
- Error stack traces
- Coverage visualization

### Debug in VS Code

`.vscode/launch.json`:

```json
{
  "type": "node",
  "request": "launch",
  "name": "Debug Vitest Tests",
  "runtimeExecutable": "pnpm",
  "runtimeArgs": ["test"],
  "console": "integratedTerminal",
  "internalConsoleOptions": "neverOpen"
}
```

## 📊 Test Statistieken

### Huidige Coverage

| Component | Tests | Status |
|-----------|-------|--------|
| **Architecture** | 26 | ✅ 100% |
| **Syntax** | 10 | ✅ 100% |
| **Total** | 36 | ✅ 100% |

### Geplande Tests (Fase 2+)

- 🔲 MCP Protocol tests
- 🔲 Widget rendering tests
- 🔲 Build & bundle tests
- 🔲 Performance tests
- 🔲 Accessibility tests
- 🔲 Security tests
- 🔲 E2E tests (Playwright)

## ⚠️ Troubleshooting

### Test Failures

#### "Circular dependencies gevonden"

**Oorzaak**: Modules importeren elkaar indirect.

**Fix**:
1. Run `madge --circular src/`
2. Verwijder circulaire import
3. Refactor naar shared utility indien nodig

#### "TypeScript compilation failed"

**Oorzaak**: Type errors in code.

**Fix**:
1. Run `pnpm run tsc` voor details
2. Fix type errors
3. Gebruik `any` alleen als laatste redmiddel

#### "ESLint errors"

**Oorzaak**: Code style violations.

**Fix**:
```bash
pnpm run lint:fix
```

### Performance Issues

Als tests traag zijn:

```bash
# Run in parallel (default)
pnpm test --run

# Run sequentieel (voor debugging)
pnpm test --run --no-threads

# Run specifieke test
pnpm test path/to/test.test.ts
```

## 🚨 Test Failing Checklist

Als een test faalt bij commit/CI:

1. ✅ Run test lokaal: `pnpm test:run`
2. ✅ Check error message nauwkeurig
3. ✅ Valideer dat wijzigingen architectuur niet breken
4. ✅ Update test indien regel legitiem gewijzigd is
5. ✅ Commit alleen als alle tests slagen

## 📚 Externe Documentatie

- [Vitest Documentation](https://vitest.dev/)
- [Testing Library](https://testing-library.com/)
- [ESLint](https://eslint.org/)
- [Madge (dependency analysis)](https://github.com/pahen/madge)

## 🎯 Best Practices

### DO's ✅

- ✅ Run tests voor elke commit
- ✅ Schrijf tests voor nieuwe features
- ✅ Houd tests simpel en leesbaar
- ✅ Mock externe dependencies
- ✅ Test edge cases

### DON'Ts ❌

- ❌ Skip pre-commit hooks zonder reden
- ❌ Commit failing tests
- ❌ Gebruik `any` om type errors te fixen
- ❌ Maak circulaire dependencies
- ❌ Importeer widgets in elkaar

## 🔄 Updates & Maintenance

### Dependencies Updaten

```bash
# Update test dependencies
pnpm update -D vitest @testing-library/react @testing-library/jest-dom

# Check for vulnerabilities
pnpm audit

# Fix vulnerabilities
pnpm audit fix
```

### Test Coverage Verhogen

1. Identificeer ongeteste code: `pnpm test:coverage`
2. Open `coverage/index.html`
3. Klik op files met lage coverage
4. Schrijf tests voor ongeteste branches

---

**Laatst bijgewerkt**: 2025-01-19
**Versie**: 1.0.0 (Fase 1 - Foundation)
