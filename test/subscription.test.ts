import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { it } from 'node:test';
import { watchTransactions } from '../src/hen/subscription.ts';

it('reports the HTTP status when the event server rejects the connection', async (t) => {
  const server = createServer((_, response) => {
    response.statusCode = 404;
    response.end();
  });
  t.after(() => { server.close(); });
  await new Promise<void>((resolve) => { server.listen(0, '127.0.0.1', resolve); });
  const { port } = server.address() as AddressInfo;

  await assert.rejects(
    watchTransactions({ onBlock: () => undefined, onNotice: () => undefined }, `http://127.0.0.1:${port}/v1/ws`),
    /404/,
  );
});
