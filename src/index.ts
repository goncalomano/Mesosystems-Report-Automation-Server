import express, { NextFunction, Request, Response } from 'express';
import config from './config';
import reportRouter from './routes/reportRoute';

const app = express();

app.use(express.json({ limit: '1mb' }));

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

app.use('/api', reportRouter);

app.use((error: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(error);
  const status = (error as { status?: number }).status ?? 500;
  res.status(status).json({ error: error.message ?? 'Internal server error' });
});

app.listen(config.port, () => {
  console.log(`Report Automation API listening on port ${config.port}`);
});

export default app;
