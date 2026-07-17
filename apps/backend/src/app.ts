import express, { type Express } from 'express';
import { configureApp } from './bootstrap/index.js';

export const createApp = (): Express => {
  const app = express();
  configureApp(app);
  return app;
};
