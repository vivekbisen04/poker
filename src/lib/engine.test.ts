import { describe, expect, it } from 'vitest';
import { act, addPlayer, chipCheck, computePots, createGame, exitPlayer, rebuy, resolveShowdown, startHand } from './engine';
import { exitSettlementPreview, finalSettlement, outstandingOf, recordTransfers, settleExitNow } from './settlement';
import type { Game } from './types';

const settings = { name: 'Test', currency: '₹', buyIn: 1000, sb: 5, bb: 10 };
const ids = (g: Game) => Object.fromEntries(g.players.map((p) => [p.name, p.id]));
const stack = (g: Game, n: string) => g.players.find((p) => p.name === n)!.stack;

describe('hand flow', () => {
  it('posts blinds and acts in order (3 players)', () => {
    const g = createGame(settings, ['A', 'B', 'C']);
    const id = ids(g);
    startHand(g);
    const h = g.hand!;
    expect(h.dealerId).toBe(id.A);
    expect(h.sbId).toBe(id.B);
    expect(h.bbId).toBe(id.C);
    expect(h.toAct).toBe(id.A); // UTG = dealer in 3-handed
    act(g, { type: 'call' });
    act(g, { type: 'call' });
    expect(h.toAct).toBe(id.C); // BB option
    act(g, { type: 'check' });
    expect(g.hand!.stage).toBe('flop');
    expect(g.hand!.toAct).toBe(id.B); // first after button
    expect(chipCheck(g).ok).toBe(true);
  });

  it('awards uncontested pot when everyone folds', () => {
    const g = createGame(settings, ['A', 'B', 'C']);
    startHand(g);
    act(g, { type: 'fold' });
    act(g, { type: 'fold' });
    expect(g.hand).toBeNull();
    expect(stack(g, 'C')).toBe(1005);
    expect(stack(g, 'B')).toBe(995);
  });

  it('heads-up: dealer is small blind and acts first preflop', () => {
    const g = createGame(settings, ['A', 'B']);
    const id = ids(g);
    startHand(g);
    expect(g.hand!.sbId).toBe(id.A);
    expect(g.hand!.toAct).toBe(id.A);
  });

  it('builds side pots and runs out the board on all-ins', () => {
    const g = createGame(settings, ['A', 'B', 'C']);
    const id = ids(g);
    rebuy(g, id.C, 1000); // C has 2000
    g.players[1].stack = 300; // B short
    g.players[1].buyIn = 300;
    startHand(g); // A dealer, B sb, C bb
    act(g, { type: 'allin' }); // A 1000
    act(g, { type: 'allin' }); // B 300
    act(g, { type: 'call' }); // C calls 1000
    expect(g.hand!.stage).toBe('showdown');
    const pots = computePots(g.hand!);
    expect(pots.map((p) => p.amount)).toEqual([900, 1400]);
    expect(pots[1].eligible.sort()).toEqual([id.A, id.C].sort());
    resolveShowdown(g, [[id.B], [id.C]]);
    expect(stack(g, 'B')).toBe(900);
    expect(stack(g, 'C')).toBe(1000 + 1400);
    expect(stack(g, 'A')).toBe(0);
    expect(chipCheck(g).ok).toBe(true);
  });

  it('returns uncalled excess via single-eligible side pot', () => {
    const g = createGame(settings, ['A', 'B']);
    const id = ids(g);
    g.players[1].stack = 200;
    g.players[1].buyIn = 200;
    startHand(g); // A sb/dealer, B bb
    act(g, { type: 'allin' }); // A to 1000
    act(g, { type: 'call' }); // B all-in 200
    resolveShowdown(g, [[id.B]]);
    expect(stack(g, 'B')).toBe(400);
    expect(stack(g, 'A')).toBe(800);
  });

  it('split pot gives odd chip to first seat left of button', () => {
    const g = createGame({ ...settings, sb: 5, bb: 5 }, ['A', 'B', 'C']);
    const id = ids(g);
    startHand(g); // A dealer, B sb 5, C bb 5
    act(g, { type: 'call' }); // A calls 5 → pot 15
    act(g, { type: 'check' }); // B
    act(g, { type: 'check' }); // C
    for (let i = 0; i < 9; i++) act(g, { type: 'check' }); // flop, turn, river
    expect(g.hand!.stage).toBe('showdown');
    resolveShowdown(g, [[id.C, id.B]]);
    expect(stack(g, 'B')).toBe(1003); // 995 + 8 (odd chip)
    expect(stack(g, 'C')).toBe(1002); // 995 + 7
  });

  it('rejects rebuy during a live hand (table stakes)', () => {
    const g = createGame(settings, ['A', 'B']);
    startHand(g);
    expect(() => rebuy(g, g.players[0].id, 500)).toThrow();
  });
});

describe('join / exit / settlement', () => {
  it('worked example from the guide', () => {
    const g = createGame({ ...settings, buyIn: 500 }, ['A', 'B', 'C', 'D']);
    const id = ids(g);
    rebuy(g, id.C, 500);
    g.players[0].stack = 1200;
    g.players[1].stack = 300;
    g.players[2].stack = 0;
    g.players[3].stack = 1000;
    expect(chipCheck(g).ok).toBe(true);
    const s = finalSettlement(g);
    expect(s).toEqual([
      { from: id.C, to: id.A, amount: 700 },
      { from: id.C, to: id.D, amount: 300 },
      { from: id.B, to: id.D, amount: 200 },
    ]);
  });

  it('exit settlement now, then final settlement accounts for it', () => {
    const g = createGame({ ...settings, buyIn: 500 }, ['A', 'B', 'C']);
    const id = ids(g);
    g.players[0].stack = 900; // +400
    g.players[1].stack = 100; // -400
    g.players[2].stack = 500; // 0
    exitPlayer(g, id.A);
    expect(exitSettlementPreview(g, id.A)).toEqual([{ from: id.B, to: id.A, amount: 400 }]);
    settleExitNow(g, id.A);
    expect(outstandingOf(g, g.players[0])).toBe(0);
    // B later wins 200 back from C
    g.players[1].stack = 300;
    g.players[2].stack = 300;
    expect(finalSettlement(g)).toEqual([{ from: id.C, to: id.B, amount: 200 }]);
    recordTransfers(g, finalSettlement(g), 'final');
    expect(finalSettlement(g)).toEqual([]);
  });

  it('player leaving mid-hand is queued until the hand ends', () => {
    const g = createGame(settings, ['A', 'B', 'C']);
    const id = ids(g);
    startHand(g);
    expect(exitPlayer(g, id.A)).toBe('queued');
    act(g, { type: 'fold' });
    act(g, { type: 'fold' });
    expect(g.players[0].status).toBe('left');
    expect(g.players[0].cashedOut).toBe(1000);
  });

  it('new player joins mid-hand and is dealt next hand; returning player keeps history', () => {
    const g = createGame(settings, ['A', 'B']);
    startHand(g);
    addPlayer(g, 'Z', 700);
    expect(g.hand!.order.length).toBe(2);
    act(g, { type: 'fold' });
    startHand(g);
    expect(g.hand!.order.length).toBe(3);
    act(g, { type: 'fold' });
    act(g, { type: 'fold' });
    const z = g.players[2];
    exitPlayer(g, z.id);
    addPlayer(g, 'z', 300);
    expect(g.players.length).toBe(3);
    expect(z.buyIn).toBe(1000);
    expect(chipCheck(g).ok).toBe(true);
  });
});
