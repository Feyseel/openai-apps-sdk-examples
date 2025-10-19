# Test Suite Overzicht

## 📂 Directory Structuur

```
tests/
├── setup.ts                       # Test setup & mocks
├── architecture/                  # Architecturale validatie tests
│   ├── project-structure.test.ts
│   ├── dependency-graph.test.ts
│   └── typescript-config.test.ts
├── syntax/                        # Code quality & type safety tests
│   ├── typescript-compilation.test.ts
│   └── import-validation.test.ts
├── mcp/                          # MCP protocol tests (TODO)
├── widgets/                      # Widget unit tests (TODO)
├── build/                        # Build & bundle tests (TODO)
└── utils/                        # Test utilities (TODO)
```

## 🎯 Test Categorieën

### 1. Architecture Tests (26 tests)

**Doel**: Voorkom architecturale degradatie

- **Project Structure** (8 tests)
  - Valideert folder organisatie
  - Controleert entry points
  - Verifieert naming conventions

- **Dependency Graph** (7 tests)
  - Detecteert circulaire dependencies
  - Forceert widget isolatie
  - Valideert import boundaries

- **TypeScript Config** (11 tests)
  - Valideert tsconfig files
  - Controleert strict mode
  - Verifieert compiler opties

### 2. Syntax Tests (10 tests)

**Doel**: Garandeer code quality

- **TypeScript Compilation** (4 tests)
  - Widget compilation
  - Build script compilation
  - MCP server compilation

- **Import Validation** (6 tests)
  - Cross-widget import checks
  - Named export validation
  - Import path validation

## 🚀 Quick Start

```bash
# Run alle tests
pnpm test

# Run specifieke suite
pnpm test:architecture
pnpm test:syntax

# Watch mode
pnpm test:watch

# Coverage
pnpm test:coverage
```

## 📝 Nieuwe Tests Toevoegen

### Stap 1: Kies de juiste categorie

- `architecture/` - Project structuur, dependencies
- `syntax/` - Code style, compilation
- `widgets/` - Widget functionaliteit
- `mcp/` - MCP protocol compliance
- `build/` - Build output validatie

### Stap 2: Maak test file

```typescript
import { describe, test, expect } from 'vitest';

describe('Feature Name', () => {
  test('validates specific behavior', () => {
    // Arrange
    const input = setupInput();

    // Act
    const result = performAction(input);

    // Assert
    expect(result).toBe(expected);
  });
});
```

### Stap 3: Run test

```bash
pnpm test path/to/your.test.ts
```

## 🔧 Test Utilities

### Available Mocks

De `setup.ts` file biedt:

- `window.openai` - OpenAI sandbox API mock
- `window.webplus` - Webplus API mock
- `mapbox-gl` - Mapbox library mock
- `IntersectionObserver` - Browser API mock
- `ResizeObserver` - Browser API mock

### Custom Utilities

Maak herbruikbare test utilities in `tests/utils/`:

```typescript
// tests/utils/render-widget.ts
import { render } from '@testing-library/react';

export function renderWidget(Component, props = {}) {
  return render(<Component {...props} />);
}
```

## 📊 Coverage Targets

| Categorie | Target | Huidige Status |
|-----------|--------|----------------|
| Architecture | 100% | ✅ 100% (26/26) |
| Syntax | 100% | ✅ 100% (10/10) |
| Widgets | 80%+ | 🔲 TODO |
| MCP | 95%+ | 🔲 TODO |
| Build | 70%+ | 🔲 TODO |

## ⚡ Performance Tips

### Snelle Tests

```bash
# Run alleen changed files
pnpm test --changed

# Run gerelateerde tests
pnpm test --related src/my-file.ts

# Skip slow tests
pnpm test --exclude "**/slow/**"
```

### Parallel Execution

Vitest draait tests standaard parallel. Voor debugging:

```bash
pnpm test --no-threads
```

## 🐛 Debugging

### VS Code

1. Set breakpoint in test
2. Run "Debug Vitest Tests" launch config
3. Step through code

### Console Logging

```typescript
test('debug test', () => {
  const value = computeValue();
  console.log('Value:', value); // Zichtbaar in output
  expect(value).toBe(expected);
});
```

### Vitest UI

```bash
pnpm test:ui
```

Geeft visuele interface met:
- Test tree
- Error traces
- File coverage

## 🔄 Test Lifecycle

### Setup

`tests/setup.ts` draait **voor elke test file**:

```typescript
import '@testing-library/jest-dom';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

afterEach(() => {
  cleanup(); // Cleanup DOM na elke test
});
```

### Hooks

```typescript
describe('My Tests', () => {
  beforeAll(() => {
    // Runs once voor alle tests
  });

  beforeEach(() => {
    // Runs voor elke test
  });

  afterEach(() => {
    // Runs na elke test
  });

  afterAll(() => {
    // Runs once na alle tests
  });
});
```

## 📚 Best Practices

### ✅ DO

- Gebruik descriptieve test namen
- Test één ding per test
- Mock externe dependencies
- Cleanup na tests
- Run tests voor commit

### ❌ DON'T

- Test implementatie details
- Gebruik hardcoded paths
- Vergeet async/await
- Skip tests zonder reden
- Commit failing tests

## 🎯 Komende Features (Fase 2+)

- [ ] Widget rendering tests
- [ ] MCP protocol contract tests
- [ ] Build output validation
- [ ] Performance benchmarks
- [ ] Accessibility tests
- [ ] E2E tests (Playwright)
- [ ] Visual regression tests

## 📖 Zie Ook

- [TESTING.md](../TESTING.md) - Uitgebreide testing guide
- [PROJECT_ARCHITECTURE.md](../PROJECT_ARCHITECTURE.md) - Architectuur docs
- [Vitest Docs](https://vitest.dev/)

---

**Maintained by**: Test Automation Team
**Last Updated**: 2025-01-19
