---
name: apps-sdk
description: Complete guide for building OpenAI Apps SDK integrations with MCP servers and interactive widgets for ChatGPT. Use this when users want to create MCP servers, build interactive UI components for ChatGPT, develop Apps SDK applications, implement tool-based widgets, or work with the Model Context Protocol. Includes TypeScript/Node.js implementation, React widget development, testing workflows, deployment guidance, and production-ready templates.
---

# Apps SDK Development Guide

Complete reference for building Model Context Protocol (MCP) servers and interactive widgets for ChatGPT. This skill provides everything needed to create production-ready Apps SDK integrations.

## Quick Start

### Initialize New Project

```bash
# Use the initialization script
npx tsx scripts/init-project.ts my-app

# Or manually create project
npm create vite@latest my-app -- --template react-ts
cd my-app
npm install express cors tsx typescript @types/express @types/node
```

### Development Workflow (3 Terminals)

**Terminal 1 - MCP Server**:
```bash
cd server && npm run dev  # localhost:8000
```

**Terminal 2 - Widget Dev**:
```bash
npm run dev  # localhost:3000
```

**Terminal 3 - Expose for ChatGPT**:
```bash
npx ngrok http 8000
# Copy HTTPS URL → ChatGPT Settings → Connectors → Create
# Enter URL: {ngrok_url}/mcp
```

## Core Concepts

### MCP Protocol
- JSON-RPC 2.0 over HTTPS
- Tools advertise via `tools/list`
- Execute via `tools/call`
- Widgets render via `ui://` resources

### Three Data Levels
1. **Content** - Human-readable text response
2. **StructuredContent** - Concise data for model reasoning (≤10 items)
3. **_meta** - Complete data for widget rendering (full dataset)

### Widget Display Modes
- **inline** - Compact card in chat (default)
- **pip** - Picture-in-Picture floating window
- **fullscreen** - Full viewport experience

## Implementation Guide

### 1. Create MCP Server

Use template from `assets/templates/express-mcp/server.ts` or:

```typescript
// server/src/index.ts
app.post('/mcp', (req, res) => {
  const request = req.body;
  
  if (request.method === 'tools/list') {
    res.json({
      jsonrpc: '2.0',
      id: request.id,
      result: {
        tools: [{
          name: 'show_dashboard',
          title: 'Show Dashboard',
          description: 'Use this when the user wants to see analytics or metrics',
          inputSchema: {
            type: 'object',
            properties: {
              timeRange: { 
                type: 'string',
                enum: ['day', 'week', 'month']
              }
            }
          },
          _meta: {
            'openai/outputTemplate': 'ui://widget/dashboard.html'
          }
        }]
      }
    });
  }
});
```

### 2. Build Interactive Widget

Use template from `assets/templates/react-widget/` or:

```typescript
// src/components/Dashboard.tsx
function Dashboard() {
  const data = window.openai?.toolOutput || {};
  const displayMode = useOpenaiGlobal('displayMode');
  const [selected, setSelected] = useWidgetState(null);
  
  return (
    <div className={`dashboard ${displayMode}`}>
      {displayMode === 'fullscreen' ? (
        <DetailedView data={data} />
      ) : (
        <CompactView data={data} />
      )}
    </div>
  );
}
```

### 3. Handle Tool Responses

Structure responses with three data levels:

```typescript
async function handleToolCall(request, res) {
  const fullData = await fetchAllData(); // 1000 items
  
  res.json({
    jsonrpc: '2.0',
    id: request.id,
    result: {
      // 1. Human text
      content: [{
        type: 'text',
        text: `Found ${fullData.length} items`
      }],
      
      // 2. Model reasoning (concise)
      structuredContent: {
        items: fullData.slice(0, 10),
        totalCount: fullData.length
      },
      
      // 3. Widget data (complete)
      _meta: {
        'openai/outputTemplate': {
          type: 'embed',
          url: widgetUrl,
          data: { allItems: fullData }
        }
      }
    }
  });
}
```

## Advanced Patterns

### Multiple Widgets

Build multiple entry points with `scripts/build-widgets.ts`:

```bash
src/
├── dashboard/
│   ├── index.html
│   └── main.tsx
├── chart/
│   ├── index.html
│   └── main.tsx
└── table/
    ├── index.html
    └── main.tsx

# Build all widgets
npx tsx scripts/build-widgets.ts
```

### Authentication

```typescript
{
  securitySchemes: [{
    type: 'oauth2',
    flows: {
      authorizationCode: {
        authorizationUrl: 'https://auth.example.com/authorize',
        tokenUrl: 'https://auth.example.com/token',
        scopes: ['read', 'write']
      }
    }
  }]
}
```

### State Persistence

```typescript
// Widget state survives refreshes
const [filters, setFilters] = useWidgetState({
  category: 'all',
  sortBy: 'date'
});

// Call other tools from widget
const callTool = useCallTool();
await callTool('update_filter', { category: 'urgent' });
```

## Testing & Deployment

### Local Testing

1. **MCP Inspector**:
```bash
npx @modelcontextprotocol/inspector@latest
# Enter: http://localhost:8000/mcp
```

2. **ChatGPT Developer Mode**:
- Enable: Settings → Connectors → Advanced → Developer mode
- Create connector with ngrok URL
- Test with prompts

### Production Deployment

1. Deploy MCP server (Vercel, Railway, AWS)
2. Host widgets on CDN
3. Update widget URLs in server
4. Refresh connector in ChatGPT

### Metadata Optimization

Iterate on tool descriptions for better discovery:

```typescript
// Version 1 (too broad)
description: 'Shows data'

// Version 2 (better)
description: 'Use this when the user wants to see analytics, metrics, or dashboard'

// Version 3 (precise)
description: 'Use this when the user explicitly asks for analytics dashboard, performance metrics, or data visualization. Do not use for general data queries.'
```

## Key Files Reference

### Scripts
- `scripts/init-project.ts` - Initialize new Apps SDK project
- `scripts/build-widgets.ts` - Build multiple widgets with hashing

### References
- `references/api_reference.md` - Complete MCP protocol & widget API docs
- `references/component-patterns.md` - React patterns for widgets

### Templates
- `assets/templates/express-mcp/` - Production MCP server template
- `assets/templates/react-widget/` - Full-featured widget template

## Common Patterns

### Error Handling
```typescript
try {
  const result = await executeToolLogic(toolName, args);
  res.json({ jsonrpc: '2.0', id, result });
} catch (error) {
  res.json({
    jsonrpc: '2.0',
    id,
    error: {
      code: -32603,
      message: 'Internal error',
      data: { details: error.message }
    }
  });
}
```

### Widget Loading States
```typescript
function Widget() {
  const [loading, setLoading] = useState(true);
  const data = window.openai?.toolOutput;
  
  if (!data) return <EmptyState />;
  if (loading) return <Skeleton />;
  if (error) return <ErrorBoundary />;
  
  return <Content data={data} />;
}
```

### Responsive Design
```typescript
const displayMode = useOpenaiGlobal('displayMode');

return (
  <>
    {/* Mobile/Inline */}
    {displayMode !== 'fullscreen' && <CompactView />}
    
    {/* Desktop/Fullscreen */}
    {displayMode === 'fullscreen' && (
      <div className="flex">
        <Sidebar />
        <MainContent />
        <Inspector />
      </div>
    )}
  </>
);
```

## Debugging Tips

1. **Check JSON-RPC structure** - Must include jsonrpc: "2.0" and id
2. **Validate input schemas** - Use additionalProperties: false
3. **Test widget isolation** - Open widget HTML directly
4. **Monitor console** - Check for CSP violations
5. **Use MCP Inspector** - Test tools before ChatGPT integration

## Resources

- **OpenAI Apps SDK Docs**: https://developers.openai.com/apps-sdk
- **MCP Protocol**: https://modelcontextprotocol.io
- **Examples**: https://github.com/openai/openai-apps-sdk-examples

## Next Steps

1. Run `npx tsx scripts/init-project.ts my-app` to start
2. Customize the MCP server for your use case
3. Build widgets using React templates
4. Test with MCP Inspector
5. Deploy and connect to ChatGPT

For detailed API reference, see `references/api_reference.md`.
For component patterns, see `references/component-patterns.md`.
