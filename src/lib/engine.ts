import type { Action, Game, Hand, HandResult, LogEntry, Player, Pot, Settings, Stage } from './types';

export const uid = () => Math.random().toString(36).slice(2, 10);

const COLORS = ['#22e4ff', '#ff3df2', '#ffc83d', '#2bff88', '#ff5c7a', '#a78bfa', '#ff8a3d', '#4cc3ff', '#f472b6', '#34d399', '#e8ff3d', '#c084fc'];
export const pickColor = (i: number) => COLORS[i % COLORS.length];

export const STAGES: Stage[] = ['preflop', 'flop', 'turn', 'river', 'showdown'];
export const STAGE_LABEL: Record<Stage, string> = {
  preflop: 'Pre-Flop',
  flop: 'Flop',
  turn: 'Turn',
  river: 'River',
  showdown: 'Showdown',
};

export class GameError extends Error {}
function fail(msg: string): never {
  throw new GameError(msg);
}

export function fmt(g: Game | Settings, n: number): string {
  const cur = 'settings' in g ? g.settings.currency : g.currency;
  const sign = n < 0 ? '-' : '';
  return `${sign}${cur}${Math.abs(n).toLocaleString('en-IN')}`;
}

export function addLog(g: Game, text: string, kind: LogEntry['kind'] = 'action') {
  g.log.unshift({ id: uid(), at: Date.now(), text, kind });
  if (g.log.length > 300) g.log.length = 300;
}

export const byId = (g: Game, id: string): Player => g.players.find((p) => p.id === id) ?? fail('Unknown player');
export const nameOf = (g: Game, id: string) => g.players.find((p) => p.id === id)?.name ?? '?';

/** next id in a circular list after `from` that satisfies pred */
export function nextIn(list: string[], from: string, pred: (id: string) => boolean = () => true): string | null {
  const n = list.length;
  const i = list.indexOf(from);
  for (let k = 1; k <= n; k++) {
    const c = list[(i + k + n) % n];
    if (pred(c)) return c;
  }
  return null;
}

export const activePlayers = (g: Game) => g.players.filter((p) => p.status === 'active');
export const dealablePlayers = (g: Game) => activePlayers(g).filter((p) => p.stack > 0 && !p.leaveAfterHand);
export const livePlayers = (h: Hand) => h.order.filter((id) => !h.folded.includes(id));
export const canActPlayers = (h: Hand) => h.order.filter((id) => !h.folded.includes(id) && !h.allIn.includes(id));
export const potTotal = (h: Hand) => Object.values(h.contributed).reduce((a, b) => a + b, 0);
export const inLiveHand = (g: Game, id: string) => !!g.hand && g.hand.order.includes(id) && !g.hand.folded.includes(id);

// ───────────────────────── game setup ─────────────────────────

export function createGame(settings: Settings, names: string[]): Game {
  const now = Date.now();
  const g: Game = {
    id: uid(),
    settings,
    players: names.map((name, i) => ({
      id: uid(),
      name,
      color: pickColor(i),
      stack: settings.buyIn,
      buyIn: settings.buyIn,
      cashedOut: 0,
      status: 'active',
      joinedAt: now,
    })),
    hand: null,
    handCount: 0,
    lastDealerId: null,
    transfers: [],
    log: [],
    createdAt: now,
    ended: false,
  };
  addLog(g, `Game started · ${names.length} players · buy-in ${fmt(settings, settings.buyIn)} · blinds ${fmt(settings, settings.sb)}/${fmt(settings, settings.bb)}`, 'system');
  return g;
}

function validateAmount(n: number) {
  if (!Number.isFinite(n) || n <= 0 || Math.floor(n) !== n) fail('Enter a positive whole amount');
}

export function addPlayer(g: Game, name: string, amount: number) {
  name = name.trim();
  if (!name) fail('Enter a name');
  validateAmount(amount);
  if (activePlayers(g).some((p) => p.name.toLowerCase() === name.toLowerCase())) fail(`${name} is already at the table`);
  if (activePlayers(g).length >= 10) fail('Table is full (max 10 seats)');
  const old = g.players.find((p) => p.status === 'left' && p.name.toLowerCase() === name.toLowerCase());
  if (old) {
    // returning player keeps their history so settlement stays correct
    old.status = 'active';
    old.stack += amount;
    old.buyIn += amount;
    old.leftAt = undefined;
    addLog(g, `${old.name} re-joins with ${fmt(g, amount)}${g.hand ? ' (plays from next hand)' : ''}`, 'money');
    return;
  }
  g.players.push({
    id: uid(),
    name,
    color: pickColor(g.players.length),
    stack: amount,
    buyIn: amount,
    cashedOut: 0,
    status: 'active',
    joinedAt: Date.now(),
  });
  addLog(g, `${name} joins with ${fmt(g, amount)}${g.hand ? ' (plays from next hand)' : ''}`, 'money');
}

export function rebuy(g: Game, id: string, amount: number) {
  validateAmount(amount);
  const p = byId(g, id);
  if (p.status !== 'active') fail(`${p.name} has left the table`);
  if (inLiveHand(g, id)) fail(`Table stakes: ${p.name} can add chips only after this hand`);
  p.stack += amount;
  p.buyIn += amount;
  addLog(g, `${p.name} buys in for ${fmt(g, amount)} more (total in: ${fmt(g, p.buyIn)})`, 'money');
}

function leaveNow(g: Game, p: Player) {
  const took = p.stack;
  p.cashedOut += took;
  p.stack = 0;
  const net = p.cashedOut - p.buyIn;
  addLog(g, `${p.name} leaves with ${fmt(g, took)} · net ${net >= 0 ? '+' : ''}${fmt(g, net)}`, 'money');
  p.status = 'left';
  p.leftAt = Date.now();
  p.leaveAfterHand = false;
}

/** returns 'left' if the player left now, 'queued' if they will leave after the current hand */
export function exitPlayer(g: Game, id: string, mode: 'auto' | 'foldNow' = 'auto'): 'left' | 'queued' {
  const p = byId(g, id);
  if (p.status !== 'active') fail(`${p.name} already left`);
  if (inLiveHand(g, id)) {
    if (mode === 'foldNow') {
      forceFold(g, id);
      if (p.status === 'active') leaveNow(g, p);
      return 'left';
    }
    p.leaveAfterHand = true;
    addLog(g, `${p.name} will leave after this hand`, 'system');
    return 'queued';
  }
  leaveNow(g, p);
  return 'left';
}

export function cancelExit(g: Game, id: string) {
  const p = byId(g, id);
  p.leaveAfterHand = false;
}

export function movePlayer(g: Game, id: string, dir: -1 | 1) {
  if (g.hand) fail('Change seats between hands');
  const active = g.players.filter((p) => p.status === 'active');
  const i = active.findIndex((p) => p.id === id);
  const j = i + dir;
  if (j < 0 || j >= active.length) return;
  const a = g.players.indexOf(active[i]);
  const b = g.players.indexOf(active[j]);
  [g.players[a], g.players[b]] = [g.players[b], g.players[a]];
}

// ───────────────────────── hand flow ─────────────────────────

function put(g: Game, h: Hand, id: string, amount: number): number {
  const p = byId(g, id);
  const a = Math.max(0, Math.min(amount, p.stack));
  p.stack -= a;
  h.bets[id] = (h.bets[id] ?? 0) + a;
  h.contributed[id] = (h.contributed[id] ?? 0) + a;
  if (p.stack === 0 && !h.allIn.includes(id)) h.allIn.push(id);
  return a;
}

export function nextDealerId(g: Game): string | null {
  const ids = dealablePlayers(g).map((p) => p.id);
  if (ids.length < 2) return null;
  if (!g.lastDealerId) return ids[0];
  const all = g.players.map((p) => p.id);
  return nextIn(all, g.lastDealerId, (id) => ids.includes(id));
}

export function startHand(g: Game) {
  if (g.ended) fail('Game has ended');
  if (g.hand) fail('A hand is already in progress');
  const ids = dealablePlayers(g).map((p) => p.id);
  if (ids.length < 2) fail('Need at least 2 players with chips to deal');
  const dealerId = nextDealerId(g)!;
  const headsUp = ids.length === 2;
  // heads-up: the dealer posts the small blind and acts first pre-flop
  const sbId = headsUp ? dealerId : nextIn(ids, dealerId)!;
  const bbId = nextIn(ids, sbId)!;
  g.handCount += 1;
  const h: Hand = {
    number: g.handCount,
    dealerId,
    sbId,
    bbId,
    order: ids,
    stage: 'preflop',
    bets: {},
    contributed: {},
    folded: [],
    allIn: [],
    needsToAct: [],
    toAct: null,
    currentBet: 0,
    minRaise: g.settings.bb,
  };
  g.hand = h;
  addLog(g, `Hand #${h.number} · Dealer ${nameOf(g, dealerId)}`, 'system');
  const sb = put(g, h, sbId, g.settings.sb);
  const bb = put(g, h, bbId, g.settings.bb);
  addLog(g, `${nameOf(g, sbId)} posts SB ${fmt(g, sb)}, ${nameOf(g, bbId)} posts BB ${fmt(g, bb)}`);
  h.currentBet = Math.max(sb, bb);
  h.needsToAct = canActPlayers(h);
  afterAction(g, bbId);
}

export function act(g: Game, action: Action) {
  const h = g.hand ?? fail('No hand in progress');
  if (h.stage === 'showdown' || !h.toAct) fail('Betting is closed — pick the winner');
  const id = h.toAct;
  const p = byId(g, id);
  const bet = h.bets[id] ?? 0;
  const toCall = Math.max(0, h.currentBet - bet);

  const raiseTo = (to: number) => {
    const max = bet + p.stack;
    if (to > max) fail(`${p.name} only has ${fmt(g, p.stack)}`);
    if (to <= h.currentBet) fail('A raise must be more than the current bet');
    const minTo = h.currentBet + h.minRaise;
    if (to < minTo && to !== max) fail(`Minimum ${h.currentBet ? 'raise' : 'bet'} is to ${fmt(g, minTo)}`);
    put(g, h, id, to - bet);
    const increment = to - h.currentBet;
    if (increment >= h.minRaise) h.minRaise = increment;
    const wasBet = h.currentBet === 0;
    h.currentBet = to;
    h.needsToAct = canActPlayers(h).filter((x) => x !== id);
    const allIn = p.stack === 0 ? ' (ALL-IN)' : '';
    addLog(g, `${p.name} ${wasBet ? 'bets' : 'raises to'} ${fmt(g, to)}${allIn}`);
  };

  switch (action.type) {
    case 'fold':
      h.folded.push(id);
      addLog(g, `${p.name} folds`);
      break;
    case 'check':
      if (toCall > 0) fail(`Can't check — ${fmt(g, toCall)} to call`);
      addLog(g, `${p.name} checks`);
      break;
    case 'call': {
      if (toCall === 0) fail('Nothing to call — check instead');
      const paid = put(g, h, id, toCall);
      addLog(g, `${p.name} calls ${fmt(g, paid)}${p.stack === 0 ? ' (ALL-IN)' : ''}`);
      break;
    }
    case 'raise':
      raiseTo(action.to);
      break;
    case 'allin': {
      const to = bet + p.stack;
      if (p.stack === 0) fail('Already all-in');
      if (to > h.currentBet) raiseTo(to);
      else {
        const paid = put(g, h, id, p.stack);
        addLog(g, `${p.name} calls ${fmt(g, paid)} (ALL-IN)`);
      }
      break;
    }
  }
  h.needsToAct = h.needsToAct.filter((x) => x !== id);
  afterAction(g, id);
}

/** fold a player out of turn (used when someone leaves mid-hand) */
export function forceFold(g: Game, id: string) {
  const h = g.hand;
  if (!h || !inLiveHand(g, id)) return;
  if (h.toAct === id) {
    act(g, { type: 'fold' });
    return;
  }
  h.folded.push(id);
  h.needsToAct = h.needsToAct.filter((x) => x !== id);
  addLog(g, `${nameOf(g, id)} folds`);
  const live = livePlayers(h);
  if (live.length === 1) awardUncontested(g, live[0]);
  else if (h.stage !== 'showdown' && h.needsToAct.length === 0) advanceStreet(g);
}

function afterAction(g: Game, lastId: string) {
  const h = g.hand!;
  const live = livePlayers(h);
  if (live.length === 1) {
    awardUncontested(g, live[0]);
    return;
  }
  const ca = canActPlayers(h);
  h.needsToAct = h.needsToAct.filter((x) => ca.includes(x));
  // nobody left to bet against: one player who has already matched, or everyone all-in
  if (ca.length === 0 || (ca.length === 1 && (h.bets[ca[0]] ?? 0) >= h.currentBet)) h.needsToAct = [];
  if (h.needsToAct.length === 0) {
    advanceStreet(g);
    return;
  }
  h.toAct = nextIn(h.order, lastId, (x) => h.needsToAct.includes(x));
}

function advanceStreet(g: Game) {
  const h = g.hand!;
  for (;;) {
    const next = STAGES[STAGES.indexOf(h.stage) + 1];
    h.stage = next;
    h.bets = {};
    h.currentBet = 0;
    h.minRaise = g.settings.bb;
    if (next === 'showdown') {
      h.toAct = null;
      h.needsToAct = [];
      addLog(g, `Showdown · pot ${fmt(g, potTotal(h))}`, 'system');
      return;
    }
    addLog(g, `— ${STAGE_LABEL[next]} —`, 'system');
    const ca = canActPlayers(h);
    if (ca.length >= 2) {
      h.needsToAct = [...ca];
      h.toAct = nextIn(h.order, h.dealerId, (x) => ca.includes(x));
      return;
    }
    // everyone (or all but one) is all-in: run the board out
  }
}

/** Main pot + side pots, built from what each player put in. Folded chips stay in, folded players can't win. */
export function computePots(h: Hand): Pot[] {
  const c = h.contributed;
  const levels = [...new Set(Object.values(c).filter((v) => v > 0))].sort((a, b) => a - b);
  const pots: Pot[] = [];
  let prev = 0;
  for (const lvl of levels) {
    let amount = 0;
    for (const id of Object.keys(c)) amount += Math.max(0, Math.min(c[id], lvl) - prev);
    const eligible = h.order.filter((id) => !h.folded.includes(id) && (c[id] ?? 0) >= lvl);
    prev = lvl;
    const last = pots[pots.length - 1];
    if (eligible.length === 0 && last) {
      last.amount += amount;
      continue;
    }
    if (last && last.eligible.length === eligible.length && last.eligible.every((x) => eligible.includes(x))) last.amount += amount;
    else pots.push({ amount, eligible });
  }
  return pots.filter((p) => p.amount > 0);
}

function awardUncontested(g: Game, winnerId: string) {
  const h = g.hand!;
  const total = potTotal(h);
  byId(g, winnerId).stack += total;
  addLog(g, `🏆 ${nameOf(g, winnerId)} wins ${fmt(g, total)} (everyone else folded)`, 'win');
  endHand(g, { handNumber: h.number, winners: [{ id: winnerId, amount: total }], uncontested: true });
}

/** winners[i] = ids that win pot i (several ids = split pot). Pots with one eligible player are auto-awarded. */
export function resolveShowdown(g: Game, winners: string[][]) {
  const h = g.hand ?? fail('No hand in progress');
  if (h.stage !== 'showdown') fail('Betting is not finished yet');
  const pots = computePots(h);
  const won: Record<string, number> = {};
  // odd chips go to the first winner(s) left of the button
  const seatRank = (id: string) => (h.order.indexOf(id) - h.order.indexOf(h.dealerId) - 1 + h.order.length) % h.order.length;
  pots.forEach((pot, i) => {
    const w = (pot.eligible.length === 1 ? pot.eligible : (winners[i] ?? []).filter((x) => pot.eligible.includes(x))).sort((a, b) => seatRank(a) - seatRank(b));
    if (w.length === 0) fail(`Pick a winner for ${i === 0 ? 'the main pot' : `side pot ${i}`}`);
    const share = Math.floor(pot.amount / w.length);
    const rem = pot.amount - share * w.length;
    w.forEach((id, j) => {
      const a = share + (j < rem ? 1 : 0);
      byId(g, id).stack += a;
      won[id] = (won[id] ?? 0) + a;
    });
    const label = pots.length > 1 ? (i === 0 ? 'main pot' : `side pot ${i}`) : 'the pot';
    addLog(g, `🏆 ${w.map((x) => nameOf(g, x)).join(' & ')} ${w.length > 1 ? 'split' : 'wins'} ${label} ${fmt(g, pot.amount)}`, 'win');
  });
  endHand(g, { handNumber: h.number, winners: Object.entries(won).map(([id, amount]) => ({ id, amount })), uncontested: false });
}

function endHand(g: Game, result: HandResult) {
  const h = g.hand!;
  g.lastResult = result;
  g.lastDealerId = h.dealerId;
  g.hand = null;
  for (const p of g.players) if (p.status === 'active' && p.leaveAfterHand) leaveNow(g, p);
}

/** chips must always add up: stacks + cashed out + pot === money bought in */
export function chipCheck(g: Game) {
  const totalIn = g.players.reduce((a, p) => a + p.buyIn, 0);
  const onTable = g.players.reduce((a, p) => a + p.stack + p.cashedOut, 0) + (g.hand ? potTotal(g.hand) : 0);
  return { totalIn, onTable, ok: totalIn === onTable };
}
