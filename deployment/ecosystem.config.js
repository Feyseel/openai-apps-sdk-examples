module.exports = {
  apps: [
    {
      name: 'qr-mcp-server',
      cwd: '/var/www/qr-generator/qr_server_node',
      script: 'src/server.ts',
      interpreter: 'node',
      interpreter_args: '--loader tsx',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
        // Update deze URL naar je eigen domain!
        ASSET_BASE_URL: 'https://qr.jouwdomain.com/assets'
      },
      error_file: '/var/www/qr-generator/logs/error.log',
      out_file: '/var/www/qr-generator/logs/out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
      merge_logs: true,
      autorestart: true,
      watch: false,
      max_memory_restart: '500M',
      kill_timeout: 5000,
      restart_delay: 1000,
      max_restarts: 10,
      min_uptime: '10s'
    }
  ]
};
