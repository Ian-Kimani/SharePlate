import { Controller, Get } from '@nestjs/common';
import { HealthService } from './health.service';

@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  check(): { status: 'ok' } {
    return this.healthService.getLiveness();
  }

  @Get('ready')
  ready(): { status: 'ready' } {
    return this.healthService.getReadiness();
  }
}
