import {
  Controller,
  Get,
  Injectable,
  Module,
  Res,
} from '@nestjs/common';
import {
  collectDefaultMetrics,
  Histogram,
  Registry,
} from '@prometheus-io/client';
import type { Response } from 'express';
import { AllowAnonymous } from '@thallesp/nestjs-better-auth';

@Injectable()
export class MetricsService {
  readonly registry = new Registry();

  readonly httpDuration = new Histogram({
    name: 'http_request_duration_seconds',
    help: 'Duration of completed HTTP requests in seconds',
    labelNames: ['method', 'status'] as const,
    buckets: [0.005, 0.01, 0.05, 0.1, 0.3, 0.5, 1, 2, 5],
    registers: [this.registry],
  });

  constructor() {
    collectDefaultMetrics({ register: this.registry });
  }
}

@Controller('metrics')
class MetricsController {
  constructor(private readonly metrics: MetricsService) {}

  @Get()
  @AllowAnonymous()
  async getMetrics(@Res() response: Response) {
    response.setHeader(
      'Content-Type',
      this.metrics.registry.contentType,
    );

    response.send(await this.metrics.registry.metrics());
  }
}

@Module({
  controllers: [MetricsController],
  providers: [MetricsService],
  exports: [MetricsService],
})
export class MetricsModule {}
