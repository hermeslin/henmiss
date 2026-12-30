#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { program } from 'commander';
import collectSwap from './interactive/collectSwap.ts';
import getKeyPair from './interactive/getKeyPair.ts';
import watchSwaps from './interactive/watchSwaps.ts';
import { printError } from './utils/terminal.ts';

const { version, description } = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
) as { version: string; description: string };

// Node.js ignores Ctrl+C without a listener when it is the first process of a container
process.once('SIGINT', () => process.exit(130));

program.name('henmiss').version(version).description(description);
program.hook('preAction', () => {
  if (!process.stdin.isTTY) {
    throw new Error('henmiss asks questions, so run it in a terminal. With Docker, add -it.');
  }
});
program.command('collect')
  .description('choose a swap of an Objkt and buy it')
  .action(collectSwap);
program.command('key')
  .description('get the secret key of a wallet from its mnemonic')
  .action(getKeyPair);
program.command('watch')
  .description('list new swaps, and buy an Objkt when it appears')
  .action(watchSwaps);

try {
  await program.parseAsync();
} catch (error) {
  // the prompts throw this error for Ctrl+C
  if (!(error instanceof Error && error.name === 'ExitPromptError')) {
    printError(error);
  }
  process.exitCode = 1;
}
