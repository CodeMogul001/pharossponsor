// Read-only: shows each account's address, balance and ChallengeSponsor budget.
import {encodeDeployData, formatEther, formatGwei, parseGwei} from 'viem';
import {ADDRESSES, account, challengeAbi, chain, compilePolicy, publicClient, savedPolicy} from './common.mjs';

if (await publicClient.getChainId() !== chain.id) throw new Error('RPC is not Pharos Atlantic (688689).');

// Report every missing secret at once, so it takes one rerun to fix them.
const missing = ['OWNER', 'A', 'B', 'C'].map((n) => `PRIVATE_KEY_${n}`).filter((n) => !process.env[n]?.trim());
if (missing.length) throw new Error(`Missing or empty: ${missing.join(', ')}. Add them with exactly these names.`);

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
// What the owner will pay to deploy, at the current gas price.
if (!savedPolicy()) {
  const owner = account('PRIVATE_KEY_OWNER');
  const {abi, bytecode} = compilePolicy();
  const gas = await publicClient.estimateGas({
    account: owner.address,
    data: encodeDeployData({
      abi, bytecode, args: [ADDRESSES.sponsorRegistry, owner.address, 300000n, parseGwei('20'), 10n, 0n],
    }),
  });
  const price = await publicClient.getGasPrice();
  console.log(`\nDeploy fee = gas × gas price = ${gas} × ${formatGwei(price)} gwei = ${formatEther(gas * price)} PHRS (setup transactions add a little more)`);
  if (price > parseGwei('20')) problems.push('Gas price is above the 20 gwei cap: set MAX_FEE_GWEI higher.');
}

console.log(problems.length ? `\nTo fix:\n- ${problems.join('\n- ')}` : '\nAccounts look ready.');
