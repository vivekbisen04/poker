import { addLog, byId, fmt, nameOf, uid } from './engine';
import type { Game, Player, Transfer } from './types';

export interface Suggestion {
  from: string;
  to: string;
  amount: number;
}

/** Profit / loss at the table: chips (on table + cashed out) − money bought in */
export const netOf = (p: Player) => p.stack + p.cashedOut - p.buyIn;

export const paidBy = (g: Game, id: string) => g.transfers.filter((t) => t.from === id).reduce((a, t) => a + t.amount, 0);
export const receivedBy = (g: Game, id: string) => g.transfers.filter((t) => t.to === id).reduce((a, t) => a + t.amount, 0);

/**
 * What is still owed. Positive = this player should still RECEIVE money, negative = still has to PAY.
 * Payments already made (exit settlements / marked paid) are taken into account.
 */
export const outstandingOf = (g: Game, p: Player) => netOf(p) + paidBy(g, p.id) - receivedBy(g, p.id);

/** Fewest-transfers settlement: biggest debtor pays biggest creditor, repeat. */
export function minimalTransfers(balances: { id: string; amount: number }[]): Suggestion[] {
  const cred = balances.filter((b) => b.amount > 0).map((b) => ({ ...b })).sort((a, b) => b.amount - a.amount);
  const debt = balances.filter((b) => b.amount < 0).map((b) => ({ id: b.id, amount: -b.amount })).sort((a, b) => b.amount - a.amount);
  const out: Suggestion[] = [];
  let i = 0;
  let j = 0;
  while (i < debt.length && j < cred.length) {
    const amt = Math.min(debt[i].amount, cred[j].amount);
    if (amt > 0) out.push({ from: debt[i].id, to: cred[j].id, amount: amt });
    debt[i].amount -= amt;
    cred[j].amount -= amt;
    if (debt[i].amount === 0) i++;
    if (cred[j].amount === 0) j++;
  }
  return out;
}

export function finalSettlement(g: Game): Suggestion[] {
  return minimalTransfers(g.players.map((p) => ({ id: p.id, amount: outstandingOf(g, p) })));
}

/**
 * Settle a player who left, right now, against the players still sitting (using their current stacks).
 * Winner leaving → paid by players currently down the most. Loser leaving → pays players currently up the most.
 * Anything that can't be matched now stays in the final settlement.
 */
export function exitSettlementPreview(g: Game, id: string): Suggestion[] {
  const p = byId(g, id);
  let bal = outstandingOf(g, p);
  if (bal === 0) return [];
  const others = g.players
    .filter((o) => o.id !== id && o.status === 'active')
    .map((o) => ({ id: o.id, amount: outstandingOf(g, o) }));
  const out: Suggestion[] = [];
  if (bal > 0) {
    for (const o of others.filter((o) => o.amount < 0).sort((a, b) => a.amount - b.amount)) {
      if (bal === 0) break;
      const amt = Math.min(bal, -o.amount);
      out.push({ from: o.id, to: id, amount: amt });
      bal -= amt;
    }
  } else {
    for (const o of others.filter((o) => o.amount > 0).sort((a, b) => b.amount - a.amount)) {
      if (bal === 0) break;
      const amt = Math.min(-bal, o.amount);
      out.push({ from: id, to: o.id, amount: amt });
      bal += amt;
    }
  }
  return out;
}

export function recordTransfers(g: Game, list: Suggestion[], reason: string) {
  for (const s of list) {
    const t: Transfer = { id: uid(), from: s.from, to: s.to, amount: s.amount, at: Date.now(), reason };
    g.transfers.push(t);
    addLog(g, `💸 ${nameOf(g, s.from)} paid ${nameOf(g, s.to)} ${fmt(g, s.amount)} (${reason})`, 'money');
  }
}

export function settleExitNow(g: Game, id: string) {
  if (g.hand) throw new Error('Finish the current hand first — stacks are still in the pot');
  const list = exitSettlementPreview(g, id);
  recordTransfers(g, list, `${nameOf(g, id)} exit`);
  return list;
}

export function settlementText(g: Game, list: Suggestion[]): string {
  const lines = [`🃏 ${g.settings.name} — settlement`, ''];
  for (const p of g.players) lines.push(`${p.name}: in ${fmt(g, p.buyIn)}, out ${fmt(g, p.stack + p.cashedOut)} → ${netOf(p) >= 0 ? '+' : ''}${fmt(g, netOf(p))}`);
  lines.push('');
  if (g.transfers.length) {
    lines.push('Already paid:');
    for (const t of g.transfers) lines.push(`✔ ${nameOf(g, t.from)} → ${nameOf(g, t.to)}: ${fmt(g, t.amount)}`);
    lines.push('');
  }
  lines.push(list.length ? 'To pay:' : 'All settled ✅');
  for (const s of list) lines.push(`👉 ${nameOf(g, s.from)} pays ${nameOf(g, s.to)} ${fmt(g, s.amount)}`);
  return lines.join('\n');
}
