# Apps SDK API Reference

Complete technical reference for MCP protocol, tool schemas, widget APIs, and component patterns.

## MCP Protocol Specification

### JSON-RPC 2.0 Structure

Every MCP request/response follows JSON-RPC 2.0:

```typescript
interface MCPRequest {
  jsonrpc: "2.0";
  id: number;
  method: string;
  params?: Record<string, any>;
  _meta?: Record<string, any>;  // OpenAI extensions
}

interface MCPResponse {
  jsonrpc: "2.0";
  id: number;
  result?: any;
  error?: {
    code: number;
    message: string;
    data?: any;
  };
}
```

### Required Methods

#### tools/list
Returns available tools with schemas:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "tools": [
      {
        "name": "tool_name",
        "title": "Human-readable title",
        "description": "When to use this tool",
        "inputSchema": { /* JSON Schema */ },
        "outputSchema": { /* Optional */ },
        "annotations": {
          "readOnlyHint": true  // Tool never writes
        },
        "_meta": {
          "openai/outputTemplate": "ui://widget/name.html",
          "openai/widgetAccessible": true,
          "openai/toolInvocation/invoking": "Loading...",
          "openai/toolInvocation/invoked": "Done!"
        }
      }
    ]
  }
}
```

#### tools/call
Executes a tool with validated inputs:

```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "params": {
    "name": "tool_name",
    "arguments": { /* tool inputs */ }
  }
}
```

Response structure:
```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "result": {
    "content": [
      { "type": "text", "text": "Human-readable response" }
    ],
    "structuredContent": {
      /* Data for model reasoning (concise) */
    },
    "_meta": {
      "openai/outputTemplate": {
        "type": "embed",
        "url": "https://example.com/widget.html",
        "width": "100%",
        "height": "500px",
        "data": { /* Full data for widget */ }
      }
    }
  }
}
```

## Widget Window APIs

### Global OpenAI Object

Widgets access context via `window.openai`:

```typescript
interface WindowOpenAI {
  // Tool output data
  toolOutput?: any;
  
  // Widget state management
  setWidgetState?: (state: any) => void;
  widgetState?: any;
  
  // Display mode control
  displayMode?: 'inline' | 'pip' | 'fullscreen';
  requestDisplayMode?: (options: { mode: string }) => Promise<void>;
  
  // Tool invocation
  callTool?: (name: string, args: any) => Promise<any>;
  
  // Theme detection
  theme?: 'light' | 'dark';
  
  // Locale
  locale?: string;
}
```

### React Hooks

```typescript
// Listen to global state changes
function useOpenaiGlobal(key: string) {
  const [value, setValue] = useState(window.openai?.[key]);
  
  useEffect(() => {
    const handler = (event: CustomEvent) => {
      if (event.detail.key === key) {
        setValue(event.detail.value);
      }
    };
    
    window.addEventListener('openai:update', handler);
    return () => window.removeEventListener('openai:update', handler);
  }, [key]);
  
  return value;
}

// Persist widget state
function useWidgetState<T>(initial: T): [T, (value: T) => void] {
  const [state, setState] = useState<T>(
    window.openai?.widgetState || initial
  );
  
  const setAndPersist = useCallback((value: T) => {
    setState(value);
    window.openai?.setWidgetState?.(value);
  }, []);
  
  return [state, setAndPersist];
}

// Call MCP tools from widget
function useCallTool() {
  return useCallback(async (name: string, args: any) => {
    if (!window.openai?.callTool) {
      throw new Error('Tool calling not available');
    }
    return window.openai.callTool(name, args);
  }, []);
}
```

## Tool Schema Patterns

### Input Validation

```typescript
{
  inputSchema: {
    type: 'object',
    properties: {
      query: {
        type: 'string',
        description: 'Search query',
        minLength: 1,
        maxLength: 100
      },
      filters: {
        type: 'object',
        properties: {
          category: {
            type: 'string',
            enum: ['all', 'docs', 'images']
          },
          date: {
            type: 'string',
            format: 'date'
          }
        }
      },
      limit: {
        type: 'integer',
        minimum: 1,
        maximum: 100,
        default: 10
      }
    },
    required: ['query'],
    additionalProperties: false
  }
}
```

### Output Schema (Optional)

```typescript
{
  outputSchema: {
    type: 'object',
    properties: {
      results: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            title: { type: 'string' },
            url: { type: 'string', format: 'uri' }
          }
        }
      },
      totalCount: { type: 'integer' }
    }
  }
}
```

## Authentication Patterns

### OAuth 2.1 with PKCE

```typescript
{
  securitySchemes: [{
    type: 'oauth2',
    flows: {
      authorizationCode: {
        authorizationUrl: 'https://auth.example.com/authorize',
        tokenUrl: 'https://auth.example.com/token',
        scopes: {
          'read': 'Read access',
          'write': 'Write access'
        }
      }
    }
  }]
}
```

### Bearer Token

```typescript
// In tool response for auth failure
{
  error: {
    code: -32603,
    message: 'Unauthorized'
  },
  _meta: {
    'mcp/www_authenticate': 'Bearer realm="https://api.example.com"'
  }
}
```

## Metadata Fields

### Tool Metadata

| Field | Type | Description |
|-------|------|-------------|
| `openai/outputTemplate` | string | Widget URL or resource URI |
| `openai/widgetAccessible` | boolean | Widget supports accessibility |
| `openai/toolInvocation/invoking` | string | Message while executing |
| `openai/toolInvocation/invoked` | string | Message when complete |
| `openai/confirmationRequired` | boolean | Require user confirmation |

### Response Metadata

| Field | Type | Description |
|-------|------|-------------|
| `openai/outputTemplate` | object | Widget embed configuration |
| `openai/locale` | string | User's locale (e.g., 'en-US') |
| `openai/theme` | string | Current theme ('light' or 'dark') |

## Error Codes

Standard JSON-RPC error codes:

| Code | Message | Description |
|------|---------|-------------|
| -32700 | Parse error | Invalid JSON |
| -32600 | Invalid Request | Invalid request structure |
| -32601 | Method not found | Method does not exist |
| -32602 | Invalid params | Invalid method parameters |
| -32603 | Internal error | Internal server error |

Custom error codes (extend -32000 to -32099):

| Code | Message | Description |
|------|---------|-------------|
| -32001 | Authentication required | User needs to authenticate |
| -32002 | Rate limit exceeded | Too many requests |
| -32003 | Resource not found | Requested resource missing |

## CSP Requirements

Widgets run in sandboxed iframes with strict CSP:

```
Content-Security-Policy:
  default-src 'self';
  script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://unpkg.com;
  style-src 'self' 'unsafe-inline' https://fonts.googleapis.com;
  font-src 'self' https://fonts.gstatic.com;
  img-src 'self' data: https:;
  connect-src 'self' https:;
```

Blocked APIs:
- `window.alert()`, `window.confirm()`, `window.prompt()`
- `navigator.clipboard`
- `document.domain` modifications
- Top-level navigation

## Testing Endpoints

### MCP Inspector
```bash
npx @modelcontextprotocol/inspector@latest
```

### Local Development
- MCP Server: `http://localhost:8000/mcp`
- Widget Assets: `http://localhost:4444/`
- ngrok tunnel: `npx ngrok http 8000`

### Production Checklist
- [ ] All tools have descriptions starting with "Use this when..."
- [ ] Input schemas validate all parameters
- [ ] Structured content is concise (<100 items)
- [ ] Widget data in `_meta` contains full dataset
- [ ] Error responses include helpful messages
- [ ] Authentication flows handle token refresh
- [ ] CSP headers configured correctly
- [ ] Manifest includes cache-busted URLs
