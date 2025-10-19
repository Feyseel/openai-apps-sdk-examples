import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { readFileSync } from 'fs';
import { resolve } from 'path';

dotenv.config();

const app: Express = express();
const PORT = process.env.MCP_SERVER_PORT || 8000;

// Middleware
app.use(cors());
app.use(express.json());

// Types
interface MCPRequest {
  jsonrpc: '2.0';
  method: string;
  id: number;
  params?: Record<string, any>;
  _meta?: Record<string, any>;
}

interface MCPResponse {
  jsonrpc: '2.0';
  id: number;
  result?: any;
  error?: {
    code: number;
    message: string;
    data?: any;
  };
}

interface Tool {
  name: string;
  title: string;
  description: string;
  inputSchema: any;
  outputSchema?: any;
  annotations?: Record<string, any>;
  _meta?: Record<string, any>;
}

// Tool registry
const tools: Tool[] = [
  {
    name: 'example_tool',
    title: 'Example Tool',
    description: 'Use this when the user wants to see an example',
    inputSchema: {
      type: 'object',
      properties: {
        message: {
          type: 'string',
          description: 'Message to display'
        }
      },
      additionalProperties: false
    },
    annotations: {
      readOnlyHint: true
    },
    _meta: {
      'openai/outputTemplate': 'ui://widget/example.html',
      'openai/widgetAccessible': true,
      'openai/toolInvocation/invoking': 'Loading example...',
      'openai/toolInvocation/invoked': 'Example loaded!'
    }
  }
];

// Helper functions
function getWidgetUrl(widgetName: string): string {
  const baseUrl = process.env.WIDGET_BASE_URL || 'http://localhost:4444';
  
  try {
    // Try to read manifest for production builds
    const manifest = JSON.parse(
      readFileSync(resolve('assets/manifest.json'), 'utf-8')
    );
    return `${baseUrl}/${manifest.widgets[widgetName].html}`;
  } catch {
    // Fallback for development
    return `${baseUrl}/${widgetName}.html`;
  }
}

// Validate tool inputs against schema
function validateInput(schema: any, input: any): boolean {
  // Add proper JSON Schema validation here
  // For now, basic validation
  if (schema.type === 'object' && schema.properties) {
    for (const [key, value] of Object.entries(input)) {
      if (schema.additionalProperties === false && !schema.properties[key]) {
        return false;
      }
    }
    
    if (schema.required) {
      for (const required of schema.required) {
        if (!(required in input)) {
          return false;
        }
      }
    }
  }
  
  return true;
}

// MCP endpoints
app.post('/mcp', async (req: Request, res: Response) => {
  const request = req.body as MCPRequest;
  
  // Validate JSON-RPC structure
  if (request.jsonrpc !== '2.0' || typeof request.id !== 'number') {
    return res.json({
      jsonrpc: '2.0',
      id: request.id || 0,
      error: {
        code: -32600,
        message: 'Invalid Request'
      }
    });
  }
  
  try {
    switch (request.method) {
      case 'tools/list':
        return handleToolsList(request, res);
      
      case 'tools/call':
        return await handleToolCall(request, res);
      
      default:
        return res.json({
          jsonrpc: '2.0',
          id: request.id,
          error: {
            code: -32601,
            message: 'Method not found'
          }
        });
    }
  } catch (error) {
    console.error('MCP error:', error);
    return res.json({
      jsonrpc: '2.0',
      id: request.id,
      error: {
        code: -32603,
        message: 'Internal error',
        data: {
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      }
    });
  }
});

// Handle tools/list
function handleToolsList(request: MCPRequest, res: Response) {
  res.json({
    jsonrpc: '2.0',
    id: request.id,
    result: {
      tools: tools.map(tool => ({
        ...tool,
        inputSchema: tool.inputSchema || { type: 'object' }
      }))
    }
  });
}

// Handle tools/call
async function handleToolCall(request: MCPRequest, res: Response) {
  const toolName = request.params?.name;
  const args = request.params?.arguments || {};
  const locale = request._meta?.['openai/locale'] || 'en-US';
  
  // Find tool
  const tool = tools.find(t => t.name === toolName);
  if (!tool) {
    return res.json({
      jsonrpc: '2.0',
      id: request.id,
      error: {
        code: -32602,
        message: 'Invalid params',
        data: { details: `Tool '${toolName}' not found` }
      }
    });
  }
  
  // Validate inputs
  if (!validateInput(tool.inputSchema, args)) {
    return res.json({
      jsonrpc: '2.0',
      id: request.id,
      error: {
        code: -32602,
        message: 'Invalid params',
        data: { details: 'Input validation failed' }
      }
    });
  }
  
  // Execute tool logic
  try {
    const result = await executeToolLogic(toolName, args, locale);
    
    res.json({
      jsonrpc: '2.0',
      id: request.id,
      result
    });
  } catch (error) {
    res.json({
      jsonrpc: '2.0',
      id: request.id,
      error: {
        code: -32603,
        message: 'Internal error',
        data: {
          details: error instanceof Error ? error.message : 'Tool execution failed'
        }
      }
    });
  }
}

// Execute tool-specific logic
async function executeToolLogic(
  toolName: string,
  args: any,
  locale: string
): Promise<any> {
  switch (toolName) {
    case 'example_tool':
      return {
        content: [
          {
            type: 'text',
            text: `Example executed with message: ${args.message || 'Hello!'}`
          }
        ],
        structuredContent: {
          message: args.message,
          timestamp: new Date().toISOString(),
          locale
        },
        _meta: {
          'openai/outputTemplate': {
            type: 'embed',
            url: getWidgetUrl('example'),
            width: '100%',
            height: '400px',
            data: {
              message: args.message,
              fullData: {
                // Widget gets complete data
                items: Array.from({ length: 100 }, (_, i) => ({
                  id: i,
                  name: `Item ${i}`
                })),
                config: {
                  theme: 'auto',
                  locale
                }
              }
            }
          }
        }
      };
    
    default:
      throw new Error(`Tool '${toolName}' not implemented`);
  }
}

// Health check
app.get('/health', (req: Request, res: Response) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    tools: tools.length
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 MCP server running at http://localhost:${PORT}`);
  console.log(`   MCP endpoint: http://localhost:${PORT}/mcp`);
  console.log(`   Health check: http://localhost:${PORT}/health`);
  console.log(`   Tools available: ${tools.length}`);
  console.log('');
  console.log('📝 Testing:');
  console.log(`   npx @modelcontextprotocol/inspector@latest`);
  console.log(`   Enter URL: http://localhost:${PORT}/mcp`);
  console.log('');
  console.log('🌍 Expose for ChatGPT:');
  console.log(`   npx ngrok http ${PORT}`);
});

export { app, tools };