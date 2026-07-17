import cookieParser from 'cookie-parser';
import express, { type Express } from 'express';
import { env } from '../config/env.js';

export const applyParsers = (app: Express): void => {
  app.use(express.json({ limit: env.REQUEST_BODY_SIZE_LIMIT }));
  app.use(express.urlencoded({ extended: true, limit: env.REQUEST_BODY_SIZE_LIMIT }));
  app.use(cookieParser());
};
