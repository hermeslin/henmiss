import { PassThrough } from 'node:stream';
import { mock } from 'node:test';
import { stripVTControlCharacters } from 'node:util';

export const DOWN = '\u001b[B';

/**
 * Runs a command and types an answer, plus Enter, each time the next question shows.
 * Returns the result and everything that a person would see on the screen.
 */
export const answer = async <T>(
  run: () => Promise<T>,
  steps: [question: string, keys: string][],
): Promise<{ result: T; screen: string }> => {
  const input = new PassThrough();
  // Node.js never ends a stream with this mark, so it stays open for the next question
  const output = Object.assign(new PassThrough(), { _isStdio: true });
  const remaining = [...steps];
  let screen = '';
  let unread = '';

  const mocks = [
    mock.getter(process, 'stdin', () => input as unknown as typeof process.stdin),
    mock.getter(process, 'stdout', () => output as unknown as typeof process.stdout),
    mock.method(console, 'log', (text: string) => { output.write(`${text}\n`); }),
  ];
  output.on('data', (chunk: Buffer) => {
    const text = stripVTControlCharacters(chunk.toString());
    screen += text;
    unread += text;
    const [next] = remaining;
    if (next && unread.includes(next[0])) {
      remaining.shift();
      unread = '';
      setImmediate(() => {
        input.write(next[1]);
        // apart from the keys, so the screen shows them before the question ends
        setImmediate(() => input.write('\r'));
      });
    }
  });

  try {
    const result = await run();
    if (remaining.length > 0) {
      throw new Error(`Never asked: ${remaining.map(([question]) => question).join(', ')}`);
    }
    return { result, screen };
  } finally {
    mocks.forEach((mocked) => { mocked.mock.restore(); });
  }
};
