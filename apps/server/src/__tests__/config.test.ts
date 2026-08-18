import { describe, expect, it } from 'vitest';
import { loadConfig } from '../config';

describe('Server Configuration', () => {
  it('should load default configuration values', () => {
    const config = loadConfig({});
    expect(config.host).toBe('0.0.0.0');
    expect(config.port).toBe(8080);
    expect(config.mediaRoot).toBe('D:\\DStream\\Media');
  });

  it('should parse custom PORT, HOST, and MEDIA_ROOT from environment', () => {
    const config = loadConfig({
      HOST: '127.0.0.1',
      PORT: '9000',
      MEDIA_ROOT: 'C:\\TestMedia',
    });
    expect(config.host).toBe('127.0.0.1');
    expect(config.port).toBe(9000);
    expect(config.mediaRoot).toBe('C:\\TestMedia');
  });

  it('should reject invalid non-numeric PORT', () => {
    expect(() => loadConfig({ PORT: 'abc' })).toThrow(/PORT must be an integer/);
  });

  it('should reject out-of-range PORT values', () => {
    expect(() => loadConfig({ PORT: '-1' })).toThrow(/PORT must be an integer/);
    expect(() => loadConfig({ PORT: '70000' })).toThrow(/PORT must be an integer/);
  });

  it('should reject empty HOST value', () => {
    expect(() => loadConfig({ HOST: '   ' })).toThrow(/HOST cannot be empty/);
  });
});
