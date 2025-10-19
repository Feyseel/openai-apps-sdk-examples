import { ChildProcess, spawn } from 'child_process';
import EventSource from 'eventsource';
import path from 'path';

export interface MCPServerHelper {
  start: () => Promise<void>;
  stop: () => Promise<void>;
  url: string;
  port: number;
  isRunning: boolean;
}

export function createMCPServerHelper(port = 8000): MCPServerHelper {
  let serverProcess: ChildProcess | null = null;
  let isRunning = false;
  const serverDir = path.resolve(__dirname, '../../pizzaz_server_node');
  const url = `http://localhost:${port}`;

  async function start(): Promise<void> {
    if (isRunning) {
      return;
    }

    return new Promise((resolve, reject) => {
      // Start MCP server
      serverProcess = spawn('pnpm', ['start'], {
        cwd: serverDir,
        env: { ...process.env, PORT: port.toString() },
        stdio: ['ignore', 'pipe', 'pipe'],
      });

      let output = '';
      const timeout = setTimeout(() => {
        reject(new Error(`Server failed to start within 10 seconds. Output:\n${output}`));
      }, 10000);

      serverProcess.stdout?.on('data', (data) => {
        output += data.toString();
        // Check if server started successfully
        if (output.includes(`listening on http://localhost:${port}`) ||
            output.includes('Server listening') ||
            output.includes('Listening')) {
          clearTimeout(timeout);
          isRunning = true;
          resolve();
        }
      });

      serverProcess.stderr?.on('data', (data) => {
        output += data.toString();
      });

      serverProcess.on('error', (error) => {
        clearTimeout(timeout);
        reject(error);
      });

      serverProcess.on('exit', (code) => {
        if (code !== 0 && code !== null) {
          clearTimeout(timeout);
          reject(new Error(`Server exited with code ${code}. Output:\n${output}`));
        }
      });
    });
  }

  async function stop(): Promise<void> {
    if (!serverProcess || !isRunning) {
      return;
    }

    return new Promise((resolve) => {
      if (serverProcess) {
        serverProcess.on('exit', () => {
          isRunning = false;
          serverProcess = null;
          resolve();
        });
        serverProcess.kill();

        // Force kill after 5 seconds
        setTimeout(() => {
          if (serverProcess) {
            serverProcess.kill('SIGKILL');
          }
        }, 5000);
      } else {
        resolve();
      }
    });
  }

  return {
    start,
    stop,
    url,
    port,
    get isRunning() {
      return isRunning;
    },
  };
}

export interface SSEMessage {
  event?: string;
  data?: string;
  id?: string;
}

export function createSSEClient(url: string): {
  connect: () => Promise<EventSource>;
  close: () => void;
  onMessage: (callback: (msg: SSEMessage) => void) => void;
  onError: (callback: (error: any) => void) => void;
} {
  let eventSource: EventSource | null = null;
  const messageCallbacks: Array<(msg: SSEMessage) => void> = [];
  const errorCallbacks: Array<(error: any) => void> = [];

  function connect(): Promise<EventSource> {
    return new Promise((resolve, reject) => {
      eventSource = new EventSource(url);

      eventSource.onopen = () => {
        resolve(eventSource!);
      };

      eventSource.onmessage = (event) => {
        const message: SSEMessage = {
          event: event.type,
          data: event.data,
        };
        messageCallbacks.forEach((callback) => callback(message));
      };

      eventSource.onerror = (error) => {
        errorCallbacks.forEach((callback) => callback(error));
        reject(error);
      };
    });
  }

  function close() {
    if (eventSource) {
      eventSource.close();
      eventSource = null;
    }
  }

  function onMessage(callback: (msg: SSEMessage) => void) {
    messageCallbacks.push(callback);
  }

  function onError(callback: (error: any) => void) {
    errorCallbacks.push(callback);
  }

  return {
    connect,
    close,
    onMessage,
    onError,
  };
}
