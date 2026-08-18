import { buildApp } from './app.js';
import { loadConfig } from './config/index.js';

async function startServer(): Promise<void> {
  let config;
  try {
    config = loadConfig();
  } catch (err) {
    console.error('Failed to start DStream Server due to configuration error:');
    console.error((err as Error).message);
    process.exit(1);
  }

  const { fastify, statusManager } = buildApp(config);

  statusManager.setStatus('starting');

  try {
    await fastify.listen({ host: config.host, port: config.port });
    statusManager.setStatus('running');

    const status = statusManager.getStatus();

    console.log('\nDStream Server');
    console.log('--------------');
    console.log(`Status: ${status.status.toUpperCase()}`);
    console.log(`Host: ${status.host}`);
    console.log(`Port: ${status.port}`);
    console.log(`LAN URL: ${status.lanUrl}`);
    console.log(`Media Root: ${status.mediaRoot}\n`);
  } catch (err) {
    statusManager.setStatus('error');
    console.error('Failed to bind server to address:', err);
    process.exit(1);
  }

  // Graceful shutdown handling
  let isShuttingDown = false;
  const handleShutdown = async (signal: string): Promise<void> => {
    if (isShuttingDown) return;
    isShuttingDown = true;

    console.log(`\nReceived ${signal}. Shutting down DStream Server cleanly...`);
    statusManager.setStatus('stopping');

    try {
      await fastify.close();
      statusManager.setStatus('stopped');
      console.log('DStream Server stopped successfully.');
      process.exit(0);
    } catch (err) {
      console.error('Error during DStream Server shutdown:', err);
      process.exit(1);
    }
  };

  process.on('SIGINT', () => handleShutdown('SIGINT'));
  process.on('SIGTERM', () => handleShutdown('SIGTERM'));
}

void startServer();
