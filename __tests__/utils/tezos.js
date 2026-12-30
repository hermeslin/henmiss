import { mutez2Tez } from '../../src/utils/tezos';

describe('tezos useful utility', () => {
  it('converts mutez to tez', () => {
    expect(mutez2Tez(300000)).toBe(0.3);
  });
});
