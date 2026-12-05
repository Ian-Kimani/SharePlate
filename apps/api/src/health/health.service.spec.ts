import { HealthService } from './health.service';

describe('HealthService', () => {
  const service = new HealthService();

  it('reports a successful liveness check', () => {
    expect(service.getLiveness()).toEqual({ status: 'ok' });
  });

  it('reports readiness', () => {
    expect(service.getReadiness()).toEqual({ status: 'ready' });
  });
});
