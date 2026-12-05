import { validateEnvironment } from './env.validation';

describe('validateEnvironment', () => {
  it('applies safe development defaults', () => {
    expect(validateEnvironment({})).toEqual({ NODE_ENV: 'development', PORT: 3000 });
  });

  it('parses a valid port', () => {
    expect(validateEnvironment({ NODE_ENV: 'test', PORT: '4100' })).toEqual({
      NODE_ENV: 'test',
      PORT: 4100,
    });
  });

  it('rejects invalid ports', () => {
    expect(() => validateEnvironment({ PORT: '70000' })).toThrow(
      'PORT must be an integer between 1 and 65535',
    );
  });

  it('rejects unsupported environments', () => {
    expect(() => validateEnvironment({ NODE_ENV: 'staging' })).toThrow(
      'NODE_ENV must be development, test, or production',
    );
  });
});
