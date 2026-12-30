import http from 'http';
import { buildConnection, subscribeToOperations } from '../../src/hen/subscription';

// Answers the SignalR negotiate request the way a server without the hub does.
const startServer = () => new Promise((resolve) => {
  const server = http.createServer((request, response) => {
    response.statusCode = 404;
    response.end();
  });
  server.listen(0, '127.0.0.1', () => resolve(server));
});

describe('block event connection', () => {
  it('reports the HTTP status when the event server rejects it', async () => {
    const server = await startServer();
    const connection = buildConnection(`http://127.0.0.1:${server.address().port}/v1/ws`);

    await expect(connection.start()).rejects.toThrow(/404/);

    server.close();
  });

  it('leaves Ctrl+C to Node.js once a swap is caught, so the user can stop before the payment', async () => {
    const listeners = process.listenerCount('SIGINT');
    const handlers = {};
    const connection = {
      onreconnecting: () => {},
      onreconnected: () => {},
      onclose: () => {},
      on: (event, handler) => { handlers[event] = handler; },
      invoke: async () => {},
    };

    const swap = subscribeToOperations(connection, (message, resolve) => resolve(message), {});

    expect(process.listenerCount('SIGINT')).toBe(listeners + 1);

    handlers.operations('swap');

    await expect(swap).resolves.toBe('swap');

    expect(process.listenerCount('SIGINT')).toBe(listeners);
  });
});
