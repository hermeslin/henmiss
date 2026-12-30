import http from 'http';
import { buildConnection } from '../../src/hen/subscription';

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
});
