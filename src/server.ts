import config from './config';
import { connect } from './db/data-source';
import app from './app';

const bootstrap = async (): Promise<void> => {
  try {
    await connect();

    app.listen(config.port, () => {
      console.info(`Server started on port ${config.port} (${config.nodeEnv})`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

void bootstrap();
