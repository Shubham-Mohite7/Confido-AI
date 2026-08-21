module.exports = {
  apps: [
    {
      name: 'career-ai-backend',
      script: './src/server.js',
      instances: 'max', // Use all available CPU cores
      exec_mode: 'cluster', // Run in cluster mode
      env: {
        NODE_ENV: 'development'
      },
      env_production: {
        NODE_ENV: 'production'
      },
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
      error_file: 'logs/error.log',
      out_file: 'logs/out.log',
      merge_logs: true
    }
  ]
};
