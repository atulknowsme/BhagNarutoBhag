import { buildApp } from './app.js';
import { env } from './config/env.js';

const start = async () => {
  const { server, logger, prepare } = buildApp();

  try {
    await prepare();
    server.listen(env.PORT, '0.0.0.0', () => {
      logger.info(`server listening on port ${env.PORT}`);
    });
  } catch (error) {
    logger.error(error, 'failed to start server');
    process.exit(1);
  }
};

void start();
