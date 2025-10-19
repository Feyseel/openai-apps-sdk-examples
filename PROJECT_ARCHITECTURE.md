# Project Architecture & Code Standards

## Overview

This repository is an **Apps SDK Examples Gallery** that showcases UI widget components designed to work with the OpenAI Apps SDK and Model Context Protocol (MCP). The project demonstrates how to build interactive widgets that can be embedded in ChatGPT conversations through MCP servers.

**Version**: 5.0.16
**Package Manager**: pnpm 10.13.1
**Primary Technologies**: React 19, Vite 7, TypeScript 5.9, Tailwind CSS 4.1

---

## Project Structure

### Root Directory Layout

```
openai-apps-sdk-examples/
├── src/                          # Widget source code (React components)
├── assets/                       # Built widget bundles (HTML/JS/CSS)
├── pizzaz_server_node/           # Node.js MCP server implementation
├── pizzaz_server_python/         # Python MCP server implementation
├── solar-system_server_python/   # Python MCP server for solar system widget
├── build-all.mts                 # Build orchestrator for widgets
├── dev-all.mts                   # Development server orchestrator
├── vite.config.mts               # Vite dev server configuration
├── vite.host.config.mts          # Vite host-specific configuration
├── package.json                  # Root workspace dependencies
├── pnpm-workspace.yaml           # pnpm workspace configuration
└── tsconfig.json                 # TypeScript project references
```

### Source Directory (`src/`)

The `src/` directory contains individual widget implementations, each in its own subdirectory:

- **pizzaz/** - Interactive map widget with Mapbox integration
- **pizzaz-carousel/** - Carousel component for displaying items
- **pizzaz-albums/** - Photo album/film strip viewer
- **pizzaz-list/** - List view component
- **pizzaz-video/** - Video player widget
- **todo/** - Todo list manager with drag-and-drop
- **solar-system/** - 3D solar system visualization using Three.js

Each widget directory contains:
- `index.jsx` or `index.tsx` - Entry point that renders the component
- Component-specific files (`.jsx`, `.jsx`, `.css`)
- Assets (images, JSON data)

### Shared Utilities (`src/`)

Common utilities and hooks used across widgets:

- **types.ts** - TypeScript type definitions for OpenAI globals and APIs
- **use-openai-global.ts** - Hook to access OpenAI sandbox globals
- **use-widget-props.ts** - Hook to retrieve tool output data
- **use-widget-state.ts** - Hook for persistent widget state management
- **use-display-mode.ts** - Hook to detect display mode (pip/inline/fullscreen)
- **use-max-height.ts** - Hook to get maximum available height
- **media-queries.ts** - Responsive breakpoint utilities
- **utils/locale.ts** - Localization helpers
- **index.css** - Global Tailwind styles

---

## Architecture Overview

### Widget System Architecture

The project follows a **widget-based architecture** where each widget is:

1. **Self-contained** - Includes all dependencies (CSS, JS) bundled together
2. **MCP-compatible** - Can be served as an embedded resource via MCP
3. **Responsive** - Adapts to different display modes (pip, inline, fullscreen)
4. **State-aware** - Maintains state through OpenAI sandbox APIs

### Component Flow

```
MCP Server → Tool Call → Embedded Resource → ChatGPT Renders Widget
                ↓
         Structured Content + Metadata (_meta.openai/outputTemplate)
                ↓
         Widget Hydration with Props/State
```

### Key Architectural Patterns

#### 1. Entry Point Pattern

Each widget follows a consistent entry point pattern:

```jsx
// src/[widget-name]/index.jsx
import { createRoot } from "react-dom/client";
import App from "./[component-name]";

createRoot(document.getElementById("[widget-name]-root")).render(<App />);
```

#### 2. Props/State Pattern

Widgets receive data through two mechanisms:

**Props (from tool output)**:
```typescript
const props = useWidgetProps<{ pizzaTopping: string }>({ pizzaTopping: "pepperoni" });
```

**State (persistent across renders)**:
```typescript
const [state, setState] = useWidgetState({ count: 0 });
```

#### 3. Display Mode Adaptation

Widgets adapt to three display modes:

```typescript
const displayMode = useDisplayMode(); // "pip" | "inline" | "fullscreen"
const maxHeight = useMaxHeight();     // Available viewport height

// Conditional rendering based on mode
{displayMode === "fullscreen" && <FullscreenControls />}
```

#### 4. OpenAI Sandbox Integration

Widgets communicate with ChatGPT through the global `window.openai` API:

```typescript
// Access globals
const theme = useOpenAiGlobal("theme");
const locale = useOpenAiGlobal("locale");

// Call tools
await window.openai.callTool("tool-name", { arg: "value" });

// Send messages
await window.openai.sendFollowUpMessage({ prompt: "User message" });

// Request display mode change
await window.openai.requestDisplayMode({ mode: "fullscreen" });
```

---

## Build System

### Build Process Overview

The build system uses **Vite** to bundle each widget into standalone HTML/JS/CSS files:

1. **Discovery**: `build-all.mts` scans `src/**/index.{tsx,jsx}` for entry points
2. **Bundling**: Each widget is built with its CSS bundled inline
3. **Hashing**: Output files are versioned with SHA-256 hash from `package.json` version
4. **HTML Generation**: Creates self-contained HTML files with embedded CSS/JS

### Build Configuration

**Key build settings** (`build-all.mts`):

```typescript
{
  target: "es2022",
  minify: "esbuild",
  cssCodeSplit: false,           // Bundle all CSS together
  rollupOptions: {
    output: {
      format: "es",
      entryFileNames: `${name}.js`,
      inlineDynamicImports: true,  // Single JS bundle
    }
  }
}
```

### Output Structure

After build, `assets/` contains:

```
assets/
├── pizzaz-0038.html
├── pizzaz-0038.js
├── pizzaz-0038.css
├── pizzaz-carousel-0038.html
├── pizzaz-carousel-0038.js
├── pizzaz-carousel-0038.css
└── ...
```

The hash (`0038`) is derived from the package version to enable cache busting.

### Development Server

**Dev server** (`vite.config.mts`) provides:

- Multi-entry point support via custom plugin
- Hot Module Replacement (HMR)
- Per-widget CSS bundling with Tailwind
- Virtual module system for dynamic imports
- Dev endpoints: `http://localhost:4444/[widget-name].html`

---

## MCP Server Architecture

### MCP Protocol Overview

The project implements MCP servers that:

1. **List Tools** - Advertise available widgets as callable tools
2. **List Resources** - Expose widget HTML/CSS/JS as resources
3. **Handle Tool Calls** - Return structured content + widget metadata
4. **Serve Embedded Resources** - Provide widget markup via `_meta` field

### Node.js MCP Server (`pizzaz_server_node/`)

**Technology Stack**:
- `@modelcontextprotocol/sdk` - Official MCP TypeScript SDK
- `SSEServerTransport` - Server-Sent Events transport
- Node.js HTTP server

**Architecture**:

```typescript
// Widget definition
type PizzazWidget = {
  id: string;              // Tool identifier
  title: string;           // Display name
  templateUri: string;     // Resource URI (ui://widget/...)
  invoking: string;        // Tool invocation message
  invoked: string;         // Tool completion message
  html: string;            // Embedded HTML markup
  responseText: string;    // Plain text response
};

// Metadata structure
function widgetMeta(widget: PizzazWidget) {
  return {
    "openai/outputTemplate": widget.templateUri,
    "openai/toolInvocation/invoking": widget.invoking,
    "openai/toolInvocation/invoked": widget.invoked,
    "openai/widgetAccessible": true,
    "openai/resultCanProduceWidget": true
  };
}
```

**Request Handlers**:

1. **ListTools** - Returns array of tool definitions with `_meta`
2. **ListResources** - Returns array of resource definitions
3. **ReadResource** - Returns HTML content for specific URI
4. **CallTool** - Validates input, returns structured content + embedded resource

**Transport**: SSE (Server-Sent Events) over HTTP
- GET `/mcp` - SSE stream endpoint
- POST `/mcp/messages?sessionId=...` - Message posting endpoint

### Python MCP Server (`pizzaz_server_python/`)

**Technology Stack**:
- `mcp` - Python MCP SDK
- `FastMCP` - Simplified MCP server framework
- `FastAPI` + `uvicorn` - HTTP server
- `pydantic` - Data validation

**Key Differences from Node**:

```python
@mcp._mcp_server.list_tools()
async def _list_tools() -> List[types.Tool]:
    return [types.Tool(...) for widget in widgets]

@mcp._mcp_server.call_tool()
async def _call_tool_request(req: types.CallToolRequest):
    # Validate arguments with Pydantic
    payload = PizzaInput.model_validate(arguments)
    # Return embedded resource in _meta
    return types.CallToolResult(
        content=[...],
        structuredContent={"pizzaTopping": topping},
        _meta={"openai.com/widget": widget_resource}
    )
```

**MIME Type**: `text/html+skybridge` - Custom MIME for widget resources

---

## Code Standards

### TypeScript/JavaScript Standards

#### File Organization

1. **Imports Order**:
   ```typescript
   // 1. React core
   import React, { useState, useEffect } from "react";

   // 2. Third-party libraries
   import { motion } from "framer-motion";
   import mapboxgl from "mapbox-gl";

   // 3. Internal utilities/hooks
   import { useOpenAiGlobal } from "../use-openai-global";

   // 4. Assets/styles
   import "mapbox-gl/dist/mapbox-gl.css";
   ```

2. **Component Structure**:
   ```jsx
   // Type definitions first
   type WidgetProps = { ... };

   // Utility functions
   function formatDate(date: Date) { ... }

   // Sub-components
   function SubComponent() { ... }

   // Main component (default export last)
   export default function MainWidget() { ... }
   ```

#### TypeScript Configuration

**Strict Mode Enabled** (`tsconfig.app.json`):

```json
{
  "compilerOptions": {
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "target": "ES2022",
    "module": "ESNext",
    "jsx": "react-jsx",
    "jsxImportSource": "react"
  }
}
```

**Key Settings**:
- `target: ES2022` - Modern JavaScript features
- `moduleResolution: bundler` - Optimized for Vite
- `verbatimModuleSyntax: false` - Allow mixed imports
- `erasableSyntaxOnly: true` - Type-only imports

#### Naming Conventions

- **Components**: PascalCase (`TodoListItem`, `CircleCheckbox`)
- **Hooks**: camelCase with `use` prefix (`useWidgetProps`, `useClickOutside`)
- **Constants**: UPPER_SNAKE_CASE (`MAX_CARD_WIDTH_REM`, `MIME_TYPE`)
- **Variables**: camelCase (`currentPlanet`, `isOrbiting`)
- **Types/Interfaces**: PascalCase (`OpenAiGlobals`, `PizzazWidget`)

### React Standards

#### Component Patterns

1. **Functional Components Only** - No class components
2. **Hooks for State** - Use `useState`, `useEffect`, `useRef`, etc.
3. **Custom Hooks** - Extract reusable logic (e.g., `useClickOutside`)
4. **forwardRef for Refs** - When parent needs child ref access

#### State Management

**Local State**:
```jsx
const [isOpen, setIsOpen] = useState(false);
```

**Widget State (Persistent)**:
```jsx
const [widgetState, setWidgetState] = useWidgetState({ data: [] });
```

**Refs for DOM/Objects**:
```jsx
const mapRef = useRef(null);
const controlsRef = useRef();
```

#### Event Handling

Always prevent propagation when needed:

```jsx
<button
  onClick={(e) => {
    e.stopPropagation();
    handleClick();
  }}
>
```

#### Conditional Rendering

**Preferred patterns**:

```jsx
{/* Short circuit */}
{isLoading && <Spinner />}

{/* Ternary for binary choice */}
{isFullscreen ? <FullView /> : <CompactView />}

{/* AnimatePresence for animations */}
<AnimatePresence>
  {isVisible && <MotionDiv ... />}
</AnimatePresence>
```

### Styling Standards

#### Tailwind CSS

**Utility-First Approach**:

```jsx
<div className="flex items-center gap-3 px-4 py-2 rounded-lg bg-white/90 backdrop-blur-lg">
```

**Responsive Modifiers**:

```jsx
<div className="w-full md:w-1/2 lg:w-1/3">
```

**Dark Mode** (using theme from OpenAI globals):

```jsx
<div className="bg-white dark:bg-black/90 text-black dark:text-white">
```

**Custom Classes** (minimal, defined in `index.css`):

```css
@layer base {
  /* Global resets */
}

@layer utilities {
  /* Custom utilities if needed */
}
```

#### Animation Standards

**Framer Motion** is the primary animation library:

```jsx
<motion.div
  initial={{ opacity: 0, y: 20 }}
  animate={{ opacity: 1, y: 0 }}
  exit={{ opacity: 0, scale: 0.95 }}
  transition={{ type: "spring", bounce: 0.2, duration: 0.4 }}
>
```

**Common Animation Patterns**:

- **Spring transitions**: `type: "spring", bounce: 0.2, duration: 0.4`
- **Layout animations**: `layout="position"` or `layout`
- **Exit animations**: Always wrap with `<AnimatePresence>`
- **Gesture controls**: Use `useDragControls()` for drag-and-drop

#### CSS Module Usage

**Avoided** - Tailwind utilities preferred over CSS modules

### Accessibility Standards

#### ARIA Attributes

```jsx
<button
  role="button"
  aria-label="Close dialog"
  aria-expanded={isOpen}
  aria-haspopup="menu"
>
```

#### Keyboard Navigation

```jsx
<div
  role="checkbox"
  tabIndex={0}
  onKeyDown={(e) => {
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      onToggle();
    }
  }}
>
```

#### Focus Management

```jsx
<input
  ref={inputRef}
  autoFocus={shouldFocus}
  className="focus:ring-2 focus:ring-black/20 focus-visible:ring-2"
/>
```

### Performance Standards

#### Memoization

```jsx
const value = useMemo(() => expensiveCalculation(deps), [deps]);

const callback = useCallback(() => {
  doSomething();
}, [dependencies]);
```

#### Avoiding Re-renders

- Use `React.memo()` for expensive components
- Keep state close to where it's used
- Use refs for values that don't trigger re-renders

#### Asset Optimization

- **Images**: WebP format preferred (e.g., `saturn_2k.webp`)
- **Lazy Loading**: Use `useLoader` from Three.js for 3D assets
- **Code Splitting**: Dynamic imports where applicable

---

## Widget Development Guidelines

### Creating a New Widget

1. **Create Directory**: `src/new-widget/`
2. **Add Entry Point**: `src/new-widget/index.jsx`
3. **Define Root Element**: Match ID in HTML template
   ```jsx
   createRoot(document.getElementById("new-widget-root")).render(<App />);
   ```
4. **Add to Build**: Automatically picked up by `build-all.mts`
5. **Create MCP Tool**: Add widget definition to MCP server

### Widget Checklist

- [ ] Responds to `displayMode` changes
- [ ] Uses `maxHeight` for responsive sizing
- [ ] Implements `useWidgetProps` for tool output
- [ ] Uses `useWidgetState` for persistence
- [ ] Handles theme switching (light/dark)
- [ ] Provides accessible labels and keyboard navigation
- [ ] Includes smooth animations with Framer Motion
- [ ] Bundled CSS is self-contained

### Common Widget Patterns

#### Map Widget Pattern (Pizzaz)

```jsx
- Mapbox GL integration
- Fullscreen expansion button
- Sidebar for navigation
- Inspector panel for details
- Router-based state management
```

#### 3D Widget Pattern (Solar System)

```jsx
- React Three Fiber canvas
- OrbitControls for camera
- Post-processing effects
- Click handlers on 3D objects
- Camera animations with lerp
```

#### List Widget Pattern (Todo)

```jsx
- Drag-and-drop reordering (Reorder.Group)
- Inline editing
- Date picker integration
- Expandable details
- ID-based state management
```

---

## API Integration

### OpenAI Sandbox APIs

**Available Globals** (via `window.openai`):

```typescript
interface OpenAiGlobals {
  // Visual
  theme: "light" | "dark";
  userAgent: UserAgent;
  locale: string;

  // Layout
  maxHeight: number;
  displayMode: "pip" | "inline" | "fullscreen";
  safeArea: SafeArea;

  // State
  toolInput: Record<string, unknown>;
  toolOutput: Record<string, unknown> | null;
  toolResponseMetadata: Record<string, unknown> | null;
  widgetState: Record<string, unknown> | null;
  setWidgetState: (state: any) => Promise<void>;

  // Actions
  callTool: (name: string, args: object) => Promise<CallToolResponse>;
  sendFollowUpMessage: (args: { prompt: string }) => Promise<void>;
  openExternal: (payload: { href: string }) => void;
  requestDisplayMode: (args: { mode: DisplayMode }) => Promise<{ mode: DisplayMode }>;
}
```

### MCP Tool Schema

**Input Schema** (Zod validation):

```typescript
const toolInputParser = z.object({
  pizzaTopping: z.string()
});
```

**Python Validation** (Pydantic):

```python
class PizzaInput(BaseModel):
    pizza_topping: str = Field(
        ...,
        alias="pizzaTopping",
        description="Topping to mention when rendering the widget."
    )
    model_config = ConfigDict(populate_by_name=True, extra="forbid")
```

---

## Testing & Development

### Local Development

**Start Dev Server**:
```bash
pnpm run dev          # Vite dev server on :4444
```

**Build All Widgets**:
```bash
pnpm run build        # Builds to assets/
```

**Serve Built Assets**:
```bash
pnpm run serve        # Static server on :4444 with CORS
```

### Running MCP Servers

**Node.js Server**:
```bash
cd pizzaz_server_node
pnpm start            # Runs on :8000
```

**Python Server**:
```bash
python -m venv .venv
source .venv/bin/activate
pip install -r pizzaz_server_python/requirements.txt
uvicorn pizzaz_server_python.main:app --port 8000
```

### Testing in ChatGPT

1. Enable [developer mode](https://platform.openai.com/docs/guides/developer-mode)
2. Use ngrok to expose local server: `ngrok http 8000`
3. Add connector in Settings > Connectors with URL: `https://<id>.ngrok-free.app/mcp`
4. Select connector in conversation via "More" options

---

## Dependencies

### Production Dependencies

**React Ecosystem**:
- `react@19.1.1` - Core library
- `react-dom@19.1.1` - DOM rendering
- `react-router-dom@7.8.2` - Client-side routing

**UI Libraries**:
- `framer-motion@12.23.12` - Animations
- `lucide-react@0.536.0` - Icon library
- `embla-carousel-react@8.0.0` - Carousel component
- `react-datepicker@8.4.0` - Date picker

**3D Graphics**:
- `three@0.179.1` - 3D library
- `@react-three/fiber@9.3.0` - React renderer for Three.js
- `@react-three/drei@10.6.1` - Three.js helpers
- `@react-three/postprocessing@3.0.4` - Effects

**Maps**:
- `mapbox-gl@3.14.0` - Map rendering

**Utilities**:
- `clsx@2.1.1` - Class name management
- `lodash@4.17.21` - Utility functions
- `immer@10.1.1` - Immutable state updates
- `zod@4.1.5` - Schema validation
- `partial-json@0.1.7` - JSON parsing

### Development Dependencies

**Build Tools**:
- `vite@7.1.1` - Build tool and dev server
- `typescript@5.9.2` - Type checking
- `tsx@4.20.4` - TypeScript execution
- `@vitejs/plugin-react@4.5.2e` - React support

**Styling**:
- `tailwindcss@4.1.11` - CSS framework
- `@tailwindcss/vite@4.1.11` - Vite integration
- `postcss@8.5.6` - CSS processing

**Utilities**:
- `fast-glob@3.3.3` - File pattern matching
- `serve@14.2.4` - Static file server

---

## Common Pitfalls & Best Practices

### Pitfalls to Avoid

1. **Forgetting to stop propagation** in nested clickable elements
2. **Not handling display mode changes** - Always check `displayMode`
3. **Hardcoding dimensions** - Use `maxHeight` and responsive units
4. **Missing cleanup** - Always return cleanup functions from `useEffect`
5. **Not using keys** - Provide stable keys for list items
6. **Ignoring accessibility** - Add ARIA labels and keyboard handlers

### Best Practices

1. **Use Custom Hooks** - Extract reusable logic
2. **Keep Components Small** - Single responsibility principle
3. **Type Everything** - Leverage TypeScript for safety
4. **Optimize Re-renders** - Use `useMemo` and `useCallback` wisely
5. **Handle Loading States** - Show feedback during async operations
6. **Error Boundaries** - Wrap components to catch errors gracefully
7. **Consistent Naming** - Follow the project's conventions
8. **Document Complex Logic** - Add comments for non-obvious code

---

## Additional Resources

### External Documentation

- [Apps SDK Documentation](https://platform.openai.com/docs/guides/apps-sdk)
- [Model Context Protocol](https://modelcontextprotocol.io/)
- [Vite Documentation](https://vite.dev/)
- [React Three Fiber](https://docs.pmnd.rs/react-three-fiber/)
- [Framer Motion](https://www.framer.com/motion/)
- [Tailwind CSS](https://tailwindcss.com/)

### Internal References

- Widget implementations: `src/*/`
- Type definitions: `src/types.ts`
- Build configuration: `build-all.mts`, `vite.config.mts`
- MCP servers: `*_server_*/`

---

## Changelog & Versioning

**Current Version**: 5.0.16

The project uses semantic versioning. The version hash for asset files is derived from the package version to ensure cache invalidation on updates.

**Hash Generation**:
```typescript
const hash = crypto
  .createHash("sha256")
  .update(pkg.version, "utf8")
  .digest("hex")
  .slice(0, 4);
```

Version `5.0.16` → Hash `0038`

---

## Contributing

When contributing new widgets or features:

1. Follow the established patterns in existing widgets
2. Ensure TypeScript strict mode compliance
3. Test in all display modes (pip, inline, fullscreen)
4. Verify MCP server integration
5. Add documentation for complex features
6. Run build to ensure no errors

---

## License

MIT License - See [LICENSE](./LICENSE) for details.
