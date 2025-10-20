#!/usr/bin/env node

import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

console.log('🚀 Testing QR Generator MCP Server\n');

// Start the MCP server
const serverPath = join(__dirname, 'qr_server_node', 'src', 'server.ts');
const server = spawn('npx', ['tsx', serverPath], {
  stdio: ['pipe', 'pipe', 'inherit']
});

let responseBuffer = '';

server.stdout.on('data', (data) => {
  responseBuffer += data.toString();

  // Try to parse complete JSON-RPC messages
  const lines = responseBuffer.split('\n');
  responseBuffer = lines.pop() || ''; // Keep incomplete line in buffer

  lines.forEach(line => {
    if (line.trim()) {
      try {
        const response = JSON.parse(line);
        console.log('📥 Response:', JSON.stringify(response, null, 2));
      } catch (e) {
        console.log('📝 Raw:', line);
      }
    }
  });
});

function sendRequest(request) {
  console.log('\n📤 Request:', JSON.stringify(request, null, 2));
  server.stdin.write(JSON.stringify(request) + '\n');
}

// Wait a bit for server to start
setTimeout(() => {
  // Test 1: Initialize
  sendRequest({
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: { name: 'test-client', version: '1.0.0' }
    }
  });

  setTimeout(() => {
    // Test 2: List tools
    console.log('\n\n=== Testing list_qr_designs ===');
    sendRequest({
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/list'
    });

    setTimeout(() => {
      // Test 3: List designs
      console.log('\n\n=== Testing list_qr_designs tool ===');
      sendRequest({
        jsonrpc: '2.0',
        id: 3,
        method: 'tools/call',
        params: {
          name: 'list_qr_designs',
          arguments: {}
        }
      });

      setTimeout(() => {
        // Test 4: Generate QR code with classic design
        console.log('\n\n=== Testing generate_qr_code (Classic) ===');
        sendRequest({
          jsonrpc: '2.0',
          id: 4,
          method: 'tools/call',
          params: {
            name: 'generate_qr_code',
            arguments: {
              text: 'https://openai.com',
              design: 'classic'
            }
          }
        });

        setTimeout(() => {
          // Test 5: Generate QR code with custom colors
          console.log('\n\n=== Testing generate_qr_code (Custom Colors) ===');
          sendRequest({
            jsonrpc: '2.0',
            id: 5,
            method: 'tools/call',
            params: {
              name: 'generate_qr_code',
              arguments: {
                text: 'https://github.com',
                design: 'professional',
                bgColor: '#FFFFFF',
                fgColor: '#1A1A1A',
                errorCorrection: 'H'
              }
            }
          });

          setTimeout(() => {
            console.log('\n\n✅ All tests completed!\n');
            server.kill();
            process.exit(0);
          }, 1000);
        }, 1000);
      }, 1000);
    }, 1000);
  }, 1000);
}, 500);

// Handle server errors
server.on('error', (error) => {
  console.error('❌ Server error:', error);
  process.exit(1);
});

server.on('exit', (code) => {
  if (code !== 0 && code !== null) {
    console.error(`❌ Server exited with code ${code}`);
    process.exit(code);
  }
});
