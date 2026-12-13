// Moves test PHRS from B (0.019) and C (0.01) to A so A can pay for deployment.
// Dry run by default; add --broadcast to send. Safe to rerun: it stops once A has
// enough, and skips a sender that can no longer cover its amount.
import {formatEther, parseEther} from 'viem';
import {EXPLORER, account, chain, confirmed, publicClient, walletFor} from './common.mjs';

const broadcast = process.argv.includes('--broadcast');
const ENOUGH = parseEther('0.045');

if (await publicClient.getChainId() !== chain.id) throw new Error('RPC is not Pharos Atlantic (688689).');
const to = account('PRIVATE_KEY_A').address;
const balance = (address) => publicClient.getBalance({address});

for (const [name, amount] of [['B', parseEther('0.019')], ['C', parseEther('0.01')]]) {
  const before = await balance(to);
  if (before >= ENOUGH) {
    console.log(`A has ${formatEther(before)} PHRS, which is enough. Nothing more to send.`);
    break;
  }
  const from = account(`PRIVATE_KEY_${name}`);
  if (from.address === to) throw new Error(`${name} and A are the same wallet. Check the secrets.`);
  const fee = 21_000n * (await publicClient.getGasPrice()) * 2n;
  if ((await balance(from.address)) < amount + fee) {
    console.log(`Skip ${name}: not enough to send ${formatEther(amount)} PHRS (already sent?).`);
    continue;
  }
  if (!broadcast) {
    console.log(`Would send ${formatEther(amount)} PHRS from ${name} to A.`);
    continue;
  }
  const hash = await walletFor(from).sendTransaction({to, value: amount});
  await confirmed(hash);
  console.log(`Sent ${formatEther(amount)} PHRS from ${name} to A: ${EXPLORER}/tx/${hash}`);
}
console.log(`A balance: ${formatEther(await balance(to))} PHRS`);
