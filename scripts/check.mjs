// Read-only: shows each account's address, balance and ChallengeSponsor budget.
import {formatEther} from 'viem';
import {ADDRESSES, account, challengeAbi, chain, publicClient} from './common.mjs';

if (await publicClient.getChainId() !== chain.id) throw new Error('RPC is not Pharos Atlantic (688689).');

const problems = [];
for (const name of ['OWNER', 'A', 'B', 'C']) {
  const who = account(`PRIVATE_KEY_${name}`);
  const balance = await publicClient.getBalance({address: who.address});
  const budget = name === 'OWNER' ? null : await publicClient.readContract({
    address: ADDRESSES.challengeSponsor, abi: challengeAbi, functionName: 'remainingBudgetWei', args: [who.address],
  });
  console.log(`${name.padEnd(5)} ${who.address}  balance ${formatEther(balance)} PHRS${budget === null ? '' : `  sponsor budget ${formatEther(budget)}`}`);
  if (name !== 'B' && balance === 0n) problems.push(`${name} has no PHRS for gas.`);
  if ((name === 'A' || name === 'B') && budget === 0n) problems.push(`${name} has no budget on ChallengeSponsor: ask Pharos.`);
}
console.log(problems.length ? `\nTo fix:\n- ${problems.join('\n- ')}` : '\nAccounts look ready.');
