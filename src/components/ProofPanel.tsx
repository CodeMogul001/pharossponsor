import React from 'react';
import {CheckCircle2, ExternalLink} from 'lucide-react';
import {formatEther} from 'viem';
import run from '../../evidence/run.json';
import {shortAddr} from '../lib/wallet';

// Recorded results of the real Atlantic run, bundled from evidence/run.json.
// Nothing here is fetched or simulated, so it stays visible after RPC log windows move on.

const EXPLORER = 'https://atlantic.pharosscan.xyz';

interface Step {
  part: number;
  label: string;
  hash: string;
  feeWei?: string;
  senderBalanceDeltaWei?: string;
  budgetBeforeWei?: string;
  budgetAfterWei?: string;
  checks: {ok: boolean}[];
}

const steps = run.steps as Step[];

const phrs = (wei: string | bigint) => `${formatEther(BigInt(wei))} PHRS`;

const whoPaid = (s: Step): string => {
  if (s.part === 1) return `Caller paid the fee: ${phrs(s.feeWei ?? '0')}`;
  if (BigInt(s.senderBalanceDeltaWei ?? '0') === 0n) {
    const used = BigInt(s.budgetBeforeWei ?? '0') - BigInt(s.budgetAfterWei ?? '0');
    return `Sponsor paid. Sender balance unchanged, budget down ${phrs(used)}`;
  }
  return `Sender paid ${phrs(s.feeWei ?? '0')}. Budget unchanged`;
};

const GROUPS = [
  {
    part: 2,
    title: 'Native sponsored transactions (type 0x53)',
    note: "Sent through the challenge's ChallengeSponsor contract. Account B is the control.",
  },
  {
    part: 1,
    title: 'Policy boundaries on PharosSponsorPolicy',
    note: 'Direct willPay() calls to this policy. Each caller paid its own fee.',
  },
];

export const ProofPanel: React.FC = () => {
  const passed = steps.filter((s) => s.checks.every((c) => c.ok)).length;

  return (
    <section className="panel-3d rounded-xl overflow-hidden">
      <div className="border-b border-[var(--ui-border-subtle)] px-6 py-4">
        <h2 className="text-base font-semibold text-[var(--ui-text)]">Testnet Proof</h2>
        <p className="mt-0.5 text-xs text-[var(--ui-text-muted)]">
          {passed} of {steps.length} checks behaved as expected on Pharos Atlantic,{' '}
          {new Date(run.startedAt).toUTCString()}. Policy{' '}
          <a
            href={`${EXPLORER}/address/${run.policy}`}
            target="_blank"
            rel="noreferrer"
            className="font-mono text-[var(--ui-accent-text)] hover:underline"
          >
            {shortAddr(run.policy)}
          </a>
        </p>
      </div>

      {GROUPS.map((group) => (
        <div key={group.part} className="border-b border-[var(--ui-border-subtle)] last:border-b-0">
          <div className="bg-[var(--ui-surface-muted)] px-6 py-2.5">
            <p className="text-xs font-semibold text-[var(--ui-text)]">{group.title}</p>
            <p className="text-xs text-[var(--ui-text-muted)]">{group.note}</p>
          </div>
          <ul className="divide-y divide-[var(--ui-border-subtle)]">
            {steps
              .filter((s) => s.part === group.part)
              .map((s) => (
                <li key={s.hash} className="flex flex-wrap items-center justify-between gap-2 px-6 py-3">
                  <div className="flex items-start gap-2">
                    {s.checks.every((c) => c.ok) && (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#22C55E]" aria-label="As expected" />
                    )}
                    <div>
                      <p className="text-xs font-medium text-[var(--ui-text)]">{s.label}</p>
                      <p className="text-xs text-[var(--ui-text-muted)]">{whoPaid(s)}</p>
                    </div>
                  </div>
                  <a
                    href={`${EXPLORER}/tx/${s.hash}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--ui-accent-text)] hover:underline"
                  >
                    {shortAddr(s.hash, 10, 6)}
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </li>
              ))}
          </ul>
        </div>
      ))}
    </section>
  );
};
