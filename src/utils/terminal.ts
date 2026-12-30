import { clearLine, cursorTo } from 'node:readline';
import { styleText } from 'node:util';
import { password } from '@inquirer/prompts';

const { stdout } = process;
const FRAMES = ['/', '|', '\\', '-'];

type Color = 'green' | 'yellow' | 'red';

export const line = (color: Color, message: string): string => `${styleText(color, '>>')} ${message}`;

export const print = (color: Color, message: string): void => {
  console.log(line(color, message));
};

export const printError = (error: unknown): void => {
  print('red', error instanceof Error ? error.message : String(error));
};

/** Shows a message with the elapsed time on the last line until the task ends. */
export const showProgress = async <T>(
  message: string,
  task: (log: (text: string) => void) => Promise<T>,
): Promise<T> => {
  const start = Date.now();
  let frame = 0;
  const clear = () => {
    if (stdout.isTTY) {
      cursorTo(stdout, 0);
      clearLine(stdout, 0);
    }
  };
  const draw = () => {
    if (stdout.isTTY) {
      clear();
      stdout.write(`${FRAMES[frame % FRAMES.length]} ${message}, ${Math.floor((Date.now() - start) / 1000)}s`);
    }
  };
  const timer = setInterval(() => {
    frame += 1;
    draw();
  }, 200);

  draw();
  try {
    return await task((text) => {
      clear();
      console.log(text);
      draw();
    });
  } finally {
    clearInterval(timer);
    clear();
  }
};

/** Runs the task until it succeeds. Returns undefined when the user does not want to try again. */
export const retry = async <T>(
  task: () => Promise<T>,
  askAgain: () => Promise<boolean>,
): Promise<T | undefined> => {
  for (;;) {
    try {
      return await task();
    } catch (error) {
      printError(error);
      if (!await askAgain()) {
        return undefined;
      }
    }
  }
};

/** Asks for a value that must never show on the screen. */
export const askSecret = async (
  message: string,
  validate: (value: string) => boolean | string,
): Promise<string> => password({
  message, validate, mask: '*', toggleMask: false,
});

export const askSecretKey = async (): Promise<string> => askSecret(
  'Enter your Secret Key',
  (value) => /^edsk\w+$/.test(value) || 'Not the correct format',
);
