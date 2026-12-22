import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import express, { Express } from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { ValidationPipe } from '@nestjs/common';

let server: Express | undefined;

async function createServer() {
  if (server) return server;

  const { AppModule } = await import('../backend/dist/app.module.js');
  const expressApp = express();
  expressApp.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  expressApp.use(cookieParser());

  const app = await NestFactory.create(AppModule, new ExpressAdapter(expressApp));
  app.enableCors({
    origin: process.env.FRONTEND_URL ?? true,
    credentials: true,
  });
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }));
  await app.init();

  server = expressApp;
  return server;
}

export default async function handler(req: any, res: any) {
  const app = await createServer();
  return app(req, res);
}
