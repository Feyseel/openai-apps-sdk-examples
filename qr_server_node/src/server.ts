/* eslint-disable no-console */
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { URL } from "node:url";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import {
  CallToolRequestSchema,
  ListResourceTemplatesRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
  type CallToolRequest,
  type ListResourceTemplatesRequest,
  type ListResourcesRequest,
  type ListToolsRequest,
  type ReadResourceRequest,
  type Resource,
  type ResourceTemplate,
  type Tool
} from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";

type QRWidget = {
  id: string;
  title: string;
  templateUri: string;
  invoking: string;
  invoked: string;
  html: string;
  responseText: string;
};

function widgetMeta(widget: QRWidget) {
  return {
    "openai/outputTemplate": widget.templateUri,
    "openai/toolInvocation/invoking": widget.invoking,
    "openai/toolInvocation/invoked": widget.invoked,
    "openai/widgetAccessible": true,
    "openai/resultCanProduceWidget": true
  } as const;
}

// Get the base URL from environment or use localhost
const ASSET_BASE_URL = process.env.ASSET_BASE_URL || "http://localhost:4444";

const widgets: QRWidget[] = [
  {
    id: "qr-generator",
    title: "QR Code Generator",
    templateUri: "ui://widget/qr-generator.html",
    invoking: "Generating QR codes",
    invoked: "QR codes ready",
    html: `
<div id="qr-generator-root"></div>
<link rel="stylesheet" href="${ASSET_BASE_URL}/qr-generator-2d2b.css">
<script type="module" src="${ASSET_BASE_URL}/qr-generator-2d2b.js"></script>
    `.trim(),
    responseText: "Generated QR codes with 8 design styles!"
  }
];

const widgetsById = new Map<string, QRWidget>();
const widgetsByUri = new Map<string, QRWidget>();

widgets.forEach((widget) => {
  widgetsById.set(widget.id, widget);
  widgetsByUri.set(widget.templateUri, widget);
});

// QR Code design presets
const QR_DESIGNS = [
  { id: "classic", name: "Classic", description: "Standard black and white", level: "M", bgColor: "#FFFFFF", fgColor: "#000000", includeMargin: true },
  { id: "high-contrast", name: "High Contrast", description: "Maximum error correction", level: "H", bgColor: "#FFFFFF", fgColor: "#000000", includeMargin: true },
  { id: "minimal", name: "Minimal", description: "No margin, clean", level: "M", bgColor: "#FFFFFF", fgColor: "#000000", includeMargin: false },
  { id: "inverted", name: "Inverted", description: "White on black", level: "M", bgColor: "#000000", fgColor: "#FFFFFF", includeMargin: true },
  { id: "grayscale", name: "Grayscale", description: "Soft gray", level: "M", bgColor: "#F5F5F5", fgColor: "#333333", includeMargin: true },
  { id: "professional", name: "Professional", description: "Business-ready", level: "H", bgColor: "#FFFFFF", fgColor: "#1A1A1A", includeMargin: true },
  { id: "light", name: "Light", description: "Subtle gray", level: "M", bgColor: "#FAFAFA", fgColor: "#4A4A4A", includeMargin: true },
  { id: "compact", name: "Compact", description: "High density", level: "H", bgColor: "#FFFFFF", fgColor: "#000000", includeMargin: false },
];

const GenerateQRSchema = z.object({
  text: z.string().min(1).describe("Text or URL to encode in the QR code"),
  design: z.enum(["classic", "high-contrast", "minimal", "inverted", "grayscale", "professional", "light", "compact"])
    .optional()
    .default("classic")
    .describe("Design style preset for the QR code"),
});

const toolInputSchema = {
  type: "object",
  properties: {
    text: {
      type: "string",
      description: "Text or URL to encode in the QR code (required)"
    },
    design: {
      type: "string",
      enum: ["classic", "high-contrast", "minimal", "inverted", "grayscale", "professional", "light", "compact"],
      description: "Design style preset (default: classic)",
      default: "classic"
    }
  },
  required: ["text"],
  additionalProperties: false
} as const;

const widget = widgets[0];

const tools: Tool[] = [
  {
    name: "generate_qr_code",
    description: "Generate a QR code with customizable design options. Supports 8 preset designs. Returns widget displaying all QR codes in a carousel.",
    inputSchema: toolInputSchema,
    title: "Generate QR Code",
    _meta: widgetMeta(widget)
  },
  {
    name: "list_qr_designs",
    description: "List all available QR code design presets with their specifications",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false
    },
    title: "List QR Designs",
    _meta: widgetMeta(widget)
  }
];

const resources: Resource[] = widgets.map((widget) => ({
  uri: widget.templateUri,
  name: widget.title,
  description: `${widget.title} widget markup`,
  mimeType: "text/html+skybridge",
  _meta: widgetMeta(widget)
}));

const resourceTemplates: ResourceTemplate[] = widgets.map((widget) => ({
  uriTemplate: widget.templateUri,
  name: widget.title,
  description: `${widget.title} widget markup`,
  mimeType: "text/html+skybridge",
  _meta: widgetMeta(widget)
}));

function createQRServer(): Server {
  const server = new Server(
    {
      name: "qr-generator",
      version: "1.0.0"
    },
    {
      capabilities: {
        resources: {},
        tools: {}
      }
    }
  );

  server.setRequestHandler(ListResourcesRequestSchema, async (_request: ListResourcesRequest) => ({
    resources
  }));

  server.setRequestHandler(ReadResourceRequestSchema, async (request: ReadResourceRequest) => {
    const widget = widgetsByUri.get(request.params.uri);

    if (!widget) {
      throw new Error(`Unknown resource: ${request.params.uri}`);
    }

    return {
      contents: [
        {
          uri: widget.templateUri,
          mimeType: "text/html+skybridge",
          text: widget.html,
          _meta: widgetMeta(widget)
        }
      ]
    };
  });

  server.setRequestHandler(ListResourceTemplatesRequestSchema, async (_request: ListResourceTemplatesRequest) => ({
    resourceTemplates
  }));

  server.setRequestHandler(ListToolsRequestSchema, async (_request: ListToolsRequest) => ({
    tools
  }));

  server.setRequestHandler(CallToolRequestSchema, async (request: CallToolRequest) => {
    if (request.params.name === "list_qr_designs") {
      return {
        content: [
          {
            type: "text",
            text: `**Available QR Code Designs:**\n\n${QR_DESIGNS.map(d => `- **${d.name}**: ${d.description} (Error level: ${d.level})`).join('\n')}`
          }
        ],
        structuredContent: {
          designs: QR_DESIGNS,
          count: QR_DESIGNS.length
        },
        _meta: widgetMeta(widget)
      };
    }

    if (request.params.name === "generate_qr_code") {
      const args = GenerateQRSchema.parse(request.params.arguments ?? {});
      const designPreset = QR_DESIGNS.find(d => d.id === args.design) || QR_DESIGNS[0];

      return {
        content: [
          {
            type: "text",
            text: `QR Code Generated Successfully!

**Configuration:**
- Text/URL: ${args.text}
- Design: ${designPreset.name} (${designPreset.description})
- Error Correction: ${designPreset.level} (${designPreset.level === 'L' ? '7%' : designPreset.level === 'M' ? '15%' : designPreset.level === 'Q' ? '25%' : '30%'})

The widget displays all 8 design variations in a carousel for easy comparison.`
          }
        ],
        structuredContent: {
          text: args.text,
          selectedDesign: args.design,
          designName: designPreset.name
        },
        _meta: {
          ...widgetMeta(widget),
          "openai/outputTemplate": {
            type: "embed",
            url: widget.templateUri,
            data: {
              text: args.text,
              selectedDesign: args.design
            }
          }
        }
      };
    }

    throw new Error(`Unknown tool: ${request.params.name}`);
  });

  return server;
}

type SessionRecord = {
  server: Server;
  transport: SSEServerTransport;
};

const sessions = new Map<string, SessionRecord>();

const ssePath = "/mcp";
const postPath = "/mcp/messages";

async function handleSseRequest(res: ServerResponse) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  const server = createQRServer();
  const transport = new SSEServerTransport(postPath, res);
  const sessionId = transport.sessionId;

  sessions.set(sessionId, { server, transport });

  transport.onclose = async () => {
    sessions.delete(sessionId);
    await server.close();
  };

  transport.onerror = (error) => {
    console.error("SSE transport error", error);
  };

  try {
    await server.connect(transport);
  } catch (error) {
    sessions.delete(sessionId);
    console.error("Failed to start SSE session", error);
    if (!res.headersSent) {
      res.writeHead(500).end("Failed to establish SSE connection");
    }
  }
}

async function handlePostMessage(
  req: IncomingMessage,
  res: ServerResponse,
  url: URL
) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "content-type");
  const sessionId = url.searchParams.get("sessionId");

  if (!sessionId) {
    res.writeHead(400).end("Missing sessionId query parameter");
    return;
  }

  const session = sessions.get(sessionId);

  if (!session) {
    res.writeHead(404).end("Unknown session");
    return;
  }

  try {
    await session.transport.handlePostMessage(req, res);
  } catch (error) {
    console.error("Failed to process message", error);
    if (!res.headersSent) {
      res.writeHead(500).end("Failed to process message");
    }
  }
}

const portEnv = Number(process.env.PORT ?? 8000);
const port = Number.isFinite(portEnv) ? portEnv : 8000;

const httpServer = createServer(async (req: IncomingMessage, res: ServerResponse) => {
  if (!req.url) {
    res.writeHead(400).end("Missing URL");
    return;
  }

  const url = new URL(req.url, `http://${req.headers.host ?? "localhost"}`);

  // Handle CORS preflight for all routes
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "content-type"
    });
    res.end();
    return;
  }

  if (req.method === "GET" && url.pathname === ssePath) {
    await handleSseRequest(res);
    return;
  }

  if (req.method === "POST" && url.pathname === postPath) {
    await handlePostMessage(req, res, url);
    return;
  }

  // Serve static assets
  if (req.method === "GET" && url.pathname.startsWith("/assets/")) {
    try {
      // Remove leading /assets/ and prepend ../assets/
      const fileName = url.pathname.replace("/assets/", "");
      const filePath = join(process.cwd(), "..", "assets", fileName);
      console.log("Asset request received:", url.pathname);
      console.log("Attempting to serve from:", filePath);
      console.log("Current working directory:", process.cwd());

      const content = await readFile(filePath);
      console.log("File read successfully, size:", content.length, "bytes");

      const ext = url.pathname.split(".").pop();
      let contentType: string;
      if (ext === "js") {
        contentType = "application/javascript; charset=utf-8";
      } else if (ext === "css") {
        contentType = "text/css; charset=utf-8";
      } else {
        contentType = "application/octet-stream";
      }

      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Content-Type", contentType);
      res.setHeader("Cache-Control", "public, max-age=31536000");
      res.writeHead(200);
      res.end(content);
      console.log("Asset served successfully:", url.pathname, "with Content-Type:", contentType);
      return;
    } catch (error) {
      console.error("Failed to serve asset:", url.pathname);
      console.error("Error details:", error);
      res.writeHead(404).end("Asset not found");
      return;
    }
  }

  res.writeHead(404).end("Not Found");
});

httpServer.on("clientError", (err: Error, socket) => {
  console.error("HTTP client error", err);
  socket.end("HTTP/1.1 400 Bad Request\r\n\r\n");
});

httpServer.listen(port, () => {
  console.log(`QR Generator MCP server listening on http://localhost:${port}`);
  console.log(`  SSE stream: GET http://localhost:${port}${ssePath}`);
  console.log(`  Message post endpoint: POST http://localhost:${port}${postPath}?sessionId=...`);
});
