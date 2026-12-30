import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr';
import { TZKT_API } from '../config.ts';
import type { Transaction } from './swaps.ts';

interface Message {
  state: number;
  data?: Transaction[];
}

interface Handlers<T> {
  /** Called for each block with transactions. The watch ends when it returns a value. */
  onBlock: (level: number, transactions: Transaction[]) => T | undefined;
  onNotice: (notice: string) => void;
}

export const watchTransactions = async <T>(
  { onBlock, onNotice }: Handlers<T>,
  url = `${TZKT_API}/ws`,
): Promise<T> => {
  const connection = new HubConnectionBuilder()
    .configureLogging(LogLevel.None)
    .withAutomaticReconnect()
    .withUrl(url)
    .build();
  const subscribe = () => connection.invoke('SubscribeToOperations', { types: 'transaction' });

  const found = new Promise<T>((resolve, reject) => {
    connection.on('operations', ({ state, data }: Message) => {
      try {
        const result = onBlock(state, data ?? []);
        if (result !== undefined) {
          resolve(result);
        }
      } catch (error) {
        reject(error);
      }
    });
    connection.onreconnecting((error) => {
      onNotice(`Reconnecting to the server. ${error?.message ?? ''}`);
    });
    connection.onreconnected(() => {
      onNotice('Connected to the server.');
      subscribe().catch(reject);
    });
    connection.onclose(() => {
      reject(new Error('Connection closed.'));
    });
  });

  try {
    const [result] = await Promise.all([found, connection.start().then(subscribe)]);
    return result;
  } finally {
    await connection.stop();
  }
};
