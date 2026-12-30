// Tests the built program instead of the source code, in a real terminal:
//   node --test test/bundle.ts                         the bundle in dist
//   HENMISS=dist/henmiss-linux-x64 node --test ...     a binary
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { it } from 'node:test';
import { stripVTControlCharacters } from 'node:util';
import packageJson from '../package.json' with { type: 'json' };
import wallets from './wallets.json' with { type: 'json' };

const program = process.env.HENMISS ?? `${process.execPath} dist/henmiss.mjs`;

/** Runs a command, answers each question when it shows, and returns the text on the screen. */
const run = async (args: string, answers: [question: string, keys: string][] = [], env = {}): Promise<string> => {
  // script gives the program a terminal, because the questions need one
  const child = spawn('script', ['-qec', `${program} ${args}`, '/dev/null'], { env: { ...process.env, ...env } });
  let screen = '';
  let unread = '';
  child.stdout.on('data', (chunk: Buffer) => {
    const text = stripVTControlCharacters(chunk.toString());
    screen += text;
    unread += text;
    const [next] = answers;
    if (next && unread.includes(next[0])) {
      answers.shift();
      unread = '';
      // the question ignores keys from before it was ready
      setTimeout(() => child.stdin.write(`${next[1]}\r`), 200);
    }
  });
  await new Promise((resolve) => { child.on('close', resolve); });
  return screen;
};

it('prints the version of package.json', async () => {
  assert.equal((await run('--version')).trim(), packageJson.version);
});

it('gets the secret key of a wallet', async () => {
  const [wallet] = wallets;
  assert.ok(wallet);

  const screen = await run('key', [
    ['mnemonic', wallet.mnemonic], ['wallet type', ''], ['derivation path', ''], ['wallet address', wallet.hd.publicKeyHash],
  ]);

  assert.ok(screen.includes(wallet.hd.secretKey), screen);
});

it('contains everything that watch needs to connect', async (t) => {
  const server = createServer((_, response) => {
    response.statusCode = 404;
    response.end();
  });
  t.after(() => { server.close(); });
  await new Promise<void>((resolve) => { server.listen(0, '127.0.0.1', resolve); });
  const { port } = server.address() as AddressInfo;

  const screen = await run('watch', [
    ['Lower', ''], ['Upper', ''], ['Minimum', ''], ['Maximum', ''], ['Which Objkt', ''],
  ], { TEZOS_TZKT_API_SERVER: `http://127.0.0.1:${port}/v1` });

  assert.match(screen, /404/);
});
