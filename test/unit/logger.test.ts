import { Writable } from 'node:stream';

import { pino } from 'pino';
import { describe, expect, it } from 'vitest';

import { runWithLogContext } from '../../src/lib/logging/log-context.js';
import { buildPinoOptions, wrapPino } from '../../src/lib/logging/logger.js';

function capture() {
  const lines: Record<string, unknown>[] = [];
  const stream = new Writable({
    write(chunk: Buffer, _encoding, done) {
      lines.push(JSON.parse(chunk.toString()) as Record<string, unknown>);
      done();
    },
  });
  const logger = wrapPino(pino(buildPinoOptions({ level: 'info' }), stream));
  return { lines, logger };
}

describe('logger', () => {
  it('writes the message first and the fields after', () => {
    const { lines, logger } = capture();
    logger.info('checkout created', { productId: 'tent' });
    expect(lines[0]).toMatchObject({ msg: 'checkout created', productId: 'tent' });
  });

  it('redacts secrets at the top level and one level down', () => {
    const { lines, logger } = capture();
    logger.info('payment', { clientSecret: 'pi_1_secret_x', stripe: { client_secret: 'x' } });
    expect(lines[0]).toMatchObject({
      clientSecret: '[REDACTED]',
      stripe: { client_secret: '[REDACTED]' },
    });
  });

  it('adds the request context to every line', () => {
    const { lines, logger } = capture();
    runWithLogContext({ requestId: 'req-1' }, () => logger.info('inside'));
    logger.info('outside');
    expect(lines[0]).toMatchObject({ requestId: 'req-1' });
    expect(lines[1]).not.toHaveProperty('requestId');
  });
});
