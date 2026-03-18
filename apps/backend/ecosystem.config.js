/**
 * PM2 Ecosystem Configuration
 * Run with: pm2 start ecosystem.config.js
 */
module.exports = {
  apps: [
    {
      name: 'collabhub-api',
      script: 'dist/index.js',
      instances: 'max',        // cluster mode — use all CPUs
      exec_mode: 'cluster',
      max_memory_restart: '500M',
      env_production: {
        NODE_ENV: 'production',
        PORT: 3001,
      },
      // Graceful reload
      kill_timeout: 5000,
      listen_timeout: 10000,
      // Logging
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      error_file: 'logs/error.log',
      out_file: 'logs/app.log',
      merge_logs: true,
      // Auto-restart
      watch: false,
      autorestart: true,
    },
  ],
};
