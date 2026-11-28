import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import cookieParser from 'cookie-parser';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import {NestExpressApplication} from "@nestjs/platform-express"
import {join} from 'path'
import helmet from 'helmet';
import type { NextFunction, Request, Response } from 'express';
import { MetricsService } from './metrics/metrics.module';



async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule)
  app.set('trust proxy', 1);
  app.use(  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }));
  app.use(cookieParser());
  app.useStaticAssets(join(process.cwd(), 'uploads'), { prefix: '/uploads/' });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  if (process.env.NODE_ENV !== 'production') {
    const config = new DocumentBuilder()
      .setTitle('Ring Zero API')
      .setDescription('API documentation')
      .setVersion('1.0')
      .addBearerAuth({
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      }, 'access-token') // name used to reference this auth scheme
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup('api-docs', app, document);
  }

  app.enableCors({
    origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000',
    credentials: true,
  });

  const metrics = app.get(MetricsService);

  app.use((req: Request, res: Response, next: NextFunction) => {
    // Don't include Prometheus scrapes in application traffic.
    if (req.path === '/metrics') {
      return next();
    }

    const stopTimer = metrics.httpDuration.startTimer();

    res.once('finish', () => {
      stopTimer({
        method: req.method,
        status: String(res.statusCode),
      });
    });

    next();
  });

  await app.listen(process.env.PORT ?? 3001);
}
bootstrap();
