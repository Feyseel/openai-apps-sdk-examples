#!/usr/bin/env tsx
/**
 * Initialize a new Apps SDK project with MCP server and widget setup
 * Usage: npx tsx init-project.ts <project-name> [--template minimal|full]
 */

import { execSync } from 'child_process';
import { mkdirSync, writeFileSync, readFileSync } from 'fs';
import { join } from 'path';

const projectName = process.argv[2];
const template = process.argv.includes('--template') 
  ? process.argv[process.argv.indexOf('--template') + 1]
  : 'full';

if (!projectName) {
  console.error('Usage: npx tsx init-project.ts <project-name> [--template minimal|full]');
  process.exit(1);
}

console.log(`🚀 Creating Apps SDK project: ${projectName}`);
console.log(`   Template: ${template}`);

// Create project structure
const projectPath = join(process.cwd(), projectName);
mkdirSync(projectPath, { recursive: true });
mkdirSync(join(projectPath, 'src/components'), { recursive: true });
mkdirSync(join(projectPath, 'src/styles'), { recursive: true });
mkdirSync(join(projectPath, 'server/src/tools'), { recursive: true });
mkdirSync(join(projectPath, 'server/src/utils'), { recursive: true });
mkdirSync(join(projectPath, 'server/src/types'), { recursive: true });
mkdirSync(join(projectPath, 'assets'), { recursive: true });
mkdirSync(join(projectPath, 'tests'), { recursive: true });

// Create package.json
const packageJson = {
  name: projectName,
  version: "1.0.0",
  type: "module",
  scripts: {
    "dev": "concurrently \"npm:dev:widgets\" \"npm:dev:server\"",
    "dev:widgets": "vite",
    "dev:server": "cd server && npm run dev",
    "build": "npm run build:widgets && npm run build:server",
    "build:widgets": "vite build",
    "build:server": "cd server && npm run build",
    "serve": "npx http-server assets -p 4444 --cors",
    "test": "vitest",
    "lint": "eslint . --ext .ts,.tsx",
    "format": "prettier --write \"**/*.{ts,tsx,css,md}\"",
    "tunnel": "npx ngrok http 8000"
  },
  devDependencies: {
    "@types/node": "^20.0.0",
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0",
    "@vitejs/plugin-react": "^4.0.0",
    "concurrently": "^8.0.0",
    "eslint": "^8.57.0",
    "prettier": "^3.0.0",
    "typescript": "^5.0.0",
    "vite": "^5.0.0",
    "vitest": "^1.0.0"
  },
  dependencies: {
    "react": "^18.2.0",
    "react-dom": "^18.2.0"
  }
};

writeFileSync(
  join(projectPath, 'package.json'),
  JSON.stringify(packageJson, null, 2)
);

// Create vite.config.ts
const viteConfig = `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'assets',
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        // Add more entry points for multiple widgets
      }
    }
  }
});`;

writeFileSync(join(projectPath, 'vite.config.ts'), viteConfig);

// Create server package.json
const serverPackageJson = {
  name: `${projectName}-mcp-server`,
  version: "1.0.0",
  type: "module",
  scripts: {
    "dev": "tsx watch src/index.ts",
    "build": "tsc",
    "start": "node dist/index.js"
  },
  dependencies: {
    "cors": "^2.8.5",
    "express": "^4.18.0",
    "dotenv": "^16.0.0"
  },
  devDependencies: {
    "@types/cors": "^2.8.0",
    "@types/express": "^4.17.0",
    "@types/node": "^20.0.0",
    "tsx": "^4.0.0",
    "typescript": "^5.0.0"
  }
};

writeFileSync(
  join(projectPath, 'server/package.json'),
  JSON.stringify(serverPackageJson, null, 2)
);

// Create MCP server template
const serverTemplate = `import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app: Express = express();
const PORT = process.env.MCP_SERVER_PORT || 8000;

app.use(cors());
app.use(express.json());

interface MCPRequest {
  jsonrpc: string;
  method: string;
  id: number;
  params?: Record<string, any>;
  _meta?: Record<string, any>;
}

// MCP endpoint
app.post('/mcp', (req: Request, res: Response) => {
  const request: MCPRequest = req.body;

  if (request.method === 'tools/list') {
    res.json({
      jsonrpc: '2.0',
      id: request.id,
      result: {
        tools: [
          {
            name: 'example_tool',
            title: 'Example Tool',
            description: 'Use this when the user wants to see an example',
            inputSchema: {
              type: 'object',
              properties: {},
              additionalProperties: false
            },
            _meta: {
              'openai/outputTemplate': 'ui://widget/example.html'
            }
          }
        ]
      }
    });
  } else if (request.method === 'tools/call') {
    // Handle tool calls
    res.json({
      jsonrpc: '2.0',
      id: request.id,
      result: {
        content: [{ type: 'text', text: 'Tool executed!' }],
        structuredContent: { message: 'Success' }
      }
    });
  } else {
    res.json({
      jsonrpc: '2.0',
      id: request.id,
      error: { code: -32601, message: 'Method not found' }
    });
  }
});

app.listen(PORT, () => {
  console.log(\`🚀 MCP server running at http://localhost:\${PORT}\`);
  console.log(\`   Endpoint: http://localhost:\${PORT}/mcp\`);
});`;

writeFileSync(join(projectPath, 'server/src/index.ts'), serverTemplate);

// Create basic widget component
const widgetTemplate = `import React from 'react';
import { createRoot } from 'react-dom/client';

function Widget() {
  // Access tool output data
  const data = (window as any).openai?.toolOutput || {};
  
  return (
    <div className="widget-container">
      <h2>Widget Example</h2>
      <pre>{JSON.stringify(data, null, 2)}</pre>
    </div>
  );
}

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(<Widget />);
}`;

writeFileSync(join(projectPath, 'src/components/Widget.tsx'), widgetTemplate);

// Create index.html
const indexHtml = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${projectName}</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/components/Widget.tsx"></script>
  </body>
</html>`;

writeFileSync(join(projectPath, 'index.html'), indexHtml);

// Create .env template
const envTemplate = `# MCP Server
MCP_SERVER_PORT=8000
MCP_SERVER_HOST=0.0.0.0

# Widget Assets
WIDGET_SERVER_PORT=4444
WIDGET_BASE_URL=http://localhost:4444

# Development
NODE_ENV=development
DEBUG=false`;

writeFileSync(join(projectPath, '.env'), envTemplate);

// Create tsconfig.json files
const tsConfig = {
  compilerOptions: {
    target: "ES2020",
    lib: ["ES2020", "DOM"],
    jsx: "react-jsx",
    module: "ESNext",
    moduleResolution: "node",
    resolveJsonModule: true,
    strict: true,
    esModuleInterop: true,
    skipLibCheck: true,
    forceConsistentCasingInFileNames: true
  },
  include: ["src/**/*"],
  exclude: ["node_modules"]
};

writeFileSync(join(projectPath, 'tsconfig.json'), JSON.stringify(tsConfig, null, 2));
writeFileSync(join(projectPath, 'server/tsconfig.json'), JSON.stringify({
  ...tsConfig,
  compilerOptions: {
    ...tsConfig.compilerOptions,
    outDir: "./dist",
    rootDir: "./src"
  }
}, null, 2));

// Create .gitignore
const gitignore = `node_modules/
dist/
assets/
.env
*.log
.DS_Store
coverage/
*.local`;

writeFileSync(join(projectPath, '.gitignore'), gitignore);

console.log('✅ Project structure created');
console.log('\n📦 Installing dependencies...\n');

// Install dependencies
process.chdir(projectPath);
execSync('npm install', { stdio: 'inherit' });

process.chdir(join(projectPath, 'server'));
execSync('npm install', { stdio: 'inherit' });

console.log('\n✅ Project initialized successfully!');
console.log('\n🎯 Next steps:');
console.log(`   1. cd ${projectName}`);
console.log('   2. npm run dev (starts both widget and MCP server)');
console.log('   3. npx ngrok http 8000 (for testing with ChatGPT)');
console.log('\n📚 Documentation: https://developers.openai.com/apps-sdk');
