import { useEffect, useMemo, useState } from 'react';
import type { Mutate, ModalState, Tab } from '../App';
import { act, canActPlayers, chipCheck, computePots, fmt, nameOf, nextDealerId, dealablePlayers, potTotal, resolveShowdown, STAGE_LABEL, startHand, byId } from '../lib/engine';
import type { Game, Player } from '../lib/types';
import { Icon } from './Icons';

function useMedia(q: string) {
  const [m, setM] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setM(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [q]);
  return m;
}

export const initials = (n: string) =>
  n
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

export function Avatar({ p, size }: { p: Player; size?: number }) {
  return (
    <span className="avatar" style={{ ['--c' as string]: p.color, width: size, height: size, fontSize: size ? size * 0.38 : undefined }}>
      {initials(p.name)}
    </span>
  );
}

interface Props {
  g: Game;
  mutate: Mutate;
  setModal: (m: ModalState) => void;
  setTab: (t: Tab) => void;
}

export function TableView({ g, mutate, setModal, setTab }: Props) {
  const portrait = useMedia('(max-width: 720px)');
  const h = g.hand;
  const seated = g.players.filter((p) => p.status === 'active' || (h && h.order.includes(p.id)));
  const n = seated.length;
  const pot = h ? potTotal(h) : 0;
  const cards = h ? { preflop: 0, flop: 3, turn: 4, river: 5, showdown: 5 }[h.stage] : 0;
  const rx = portrait ? 42 : 45;
  const ry = portrait ? 45 : 41;
  const check = chipCheck(g);

  return (
    <div className="table-page">
      <div className="table-head">
        <div>
          <h1 className="game-title">{g.settings.name}</h1>
          <div className="chips-row">
            <span className="pill">
              Blinds {fmt(g, g.settings.sb)}/{fmt(g, g.settings.bb)}
            </span>
            <span className="pill">Buy-in {fmt(g, g.settings.buyIn)}</span>
            <span className="pill">{g.handCount ? `Hand #${g.handCount}` : 'No hands yet'}</span>
            {!check.ok && <span className="pill danger">Chip mismatch!</span>}
          </div>
        </div>
        {!g.ended && (
          <button className="btn btn-gold btn-sm" onClick={() => setModal({ type: 'join' })}>
            <Icon name="plus" /> Join
          </button>
        )}
      </div>

      <div className={`table-wrap ${portrait ? 'portrait' : ''}`}>
        <div className="felt">
          <div className="felt-inner">
            <div className="felt-logo">♠ ♥ ♣ ♦</div>
            {h ? (
              <>
                <div className={`stage-pill stage-${h.stage}`}>{STAGE_LABEL[h.stage]}</div>
                <div className="board">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <span key={i} className={`board-card ${i < cards ? 'dealt' : ''}`} style={{ animationDelay: `${(i % 3) * 90}ms` }} />
                  ))}
                </div>
                <div className="pot">
                  <span className="pot-label">POT</span>
                  <span className="pot-amt">{fmt(g, pot)}</span>
                </div>
              </>
            ) : (
              <div className="idle-center">
                {g.ended ? <b className="neon">GAME OVER</b> : <span className="muted">Waiting for the deal…</span>}
              </div>
            )}
          </div>
        </div>

        {seated.map((p, i) => {
          const ang = ((90 + (i * 360) / n) * Math.PI) / 180;
          const x = 50 + rx * Math.cos(ang);
          const y = 50 + ry * Math.sin(ang);
          const bx = 50 + rx * 0.58 * Math.cos(ang);
          const by = 50 + ry * 0.56 * Math.sin(ang);
          const inHand = !!h && h.order.includes(p.id);
          const folded = inHand && h!.folded.includes(p.id);
          const allIn = inHand && h!.allIn.includes(p.id);
          const turn = h?.toAct === p.id;
          const bet = h?.bets[p.id] ?? 0;
          const dealerId = h ? h.dealerId : null;
          const badges = [dealerId === p.id && 'D', h?.sbId === p.id && 'SB', h?.bbId === p.id && 'BB'].filter(Boolean) as string[];
          return (
            <div key={p.id}>
              <button
                className={`seat ${turn ? 'turn' : ''} ${folded ? 'folded' : ''} ${allIn ? 'allin' : ''} ${h && !inHand ? 'sitting-out' : ''}`}
                style={{ left: `${x}%`, top: `${y}%`, ['--c' as string]: p.color }}
                onClick={() => setTab('players')}
                title={`${p.name} · ${fmt(g, p.stack)}`}
              >
                <span className="seat-avatar">
                  {initials(p.name)}
                  {badges.map((b) => (
                    <i key={b} className={`badge badge-${b}`}>
                      {b}
                    </i>
                  ))}
                </span>
                <span className="seat-info">
                  <span className="seat-name">{p.name}</span>
                  <span className="seat-stack">{fmt(g, p.stack)}</span>
                </span>
                {folded && <span className="seat-tag">FOLD</span>}
                {allIn && <span className="seat-tag hot">ALL-IN</span>}
                {h && !inHand && <span className="seat-tag">NEXT HAND</span>}
                {!h && p.stack === 0 && p.status === 'active' && <span className="seat-tag hot">BUSTED</span>}
                {p.leaveAfterHand && <span className="seat-tag">LEAVING</span>}
              </button>
              {bet > 0 && (
                <span className="bet-chip" style={{ left: `${bx}%`, top: `${by}%` }}>
                  <i />
                  {fmt(g, bet)}
                </span>
              )}
            </div>
          );
        })}
      </div>

      <div className="table-bottom">
        {g.ended ? (
          <div className="panel center">
            <h2 className="panel-title">Game finished</h2>
            <p className="muted">See who pays whom on the Settle tab.</p>
            <button className="btn btn-primary" onClick={() => setTab('settle')}>
              <Icon name="money" /> View settlement
            </button>
          </div>
        ) : !h ? (
          <BetweenHands g={g} mutate={mutate} setModal={setModal} />
        ) : h.stage === 'showdown' ? (
          <Showdown g={g} mutate={mutate} />
        ) : (
          <ActionPanel g={g} mutate={mutate} />
        )}
        <Activity g={g} />
      </div>
    </div>
  );
}

function BetweenHands({ g, mutate, setModal }: { g: Game; mutate: Mutate; setModal: (m: ModalState) => void }) {
  const dealer = nextDealerId(g);
  const busted = g.players.filter((p) => p.status === 'active' && p.stack === 0);
  const ready = dealablePlayers(g).length;
  const r = g.lastResult;
  return (
    <div className="panel action-panel">
      {r && (
        <div className="last-result">
          <span className="muted">Hand #{r.handNumber}</span>
          {r.winners.map((w) => (
            <span key={w.id} className="win-line">
              🏆 <b>{nameOf(g, w.id)}</b> +{fmt(g, w.amount)}
            </span>
          ))}
        </div>
      )}
      {busted.length > 0 && (
        <div className="busted">
          {busted.map((p) => (
            <div key={p.id} className="busted-row">
              <span>
                <b>{p.name}</b> is out of chips
              </span>
              <span className="row gap">
                <button className="btn btn-gold btn-sm" onClick={() => setModal({ type: 'rebuy', id: p.id })}>
                  Rebuy
                </button>
                <button className="btn btn-ghost btn-sm" onClick={() => setModal({ type: 'exit', id: p.id })}>
                  Leave
                </button>
              </span>
            </div>
          ))}
        </div>
      )}
      <button className="btn btn-primary btn-lg block deal-btn" disabled={ready < 2} onClick={() => mutate(startHand)}>
        🂠 Deal Hand #{g.handCount + 1}
      </button>
      <p className="hint center">
        {ready < 2 ? 'Need at least 2 players with chips. Add a player or rebuy.' : `Dealer button → ${nameOf(g, dealer!)}. Blinds are posted automatically.`}
      </p>
    </div>
  );
}

function ActionPanel({ g, mutate }: { g: Game; mutate: Mutate }) {
  const h = g.hand!;
  const id = h.toAct!;
  const p = byId(g, id);
  const bet = h.bets[id] ?? 0;
  const toCall = Math.max(0, h.currentBet - bet);
  const max = bet + p.stack;
  const minTo = Math.min(max, h.currentBet + h.minRaise);
  const pot = potTotal(h);
  const othersCanAct = canActPlayers(h).filter((x) => x !== id).length > 0;
  const canRaise = othersCanAct && p.stack > toCall;
  const [to, setTo] = useState(minTo);
  useEffect(() => setTo(minTo), [id, h.stage, minTo]);

  const clamp = (v: number) => Math.max(minTo, Math.min(max, Math.round(v)));
  const presets = [
    { l: 'Min', v: minTo },
    { l: '½ Pot', v: h.currentBet + (pot + toCall) / 2 },
    { l: '¾ Pot', v: h.currentBet + ((pot + toCall) * 3) / 4 },
    { l: 'Pot', v: h.currentBet + pot + toCall },
  ];
  const verb = h.currentBet === 0 ? 'Bet' : 'Raise to';

  return (
    <div className="panel action-panel">
      <div className="to-act">
        <span className="avatar-lg" style={{ ['--c' as string]: p.color }}>
          {initials(p.name)}
        </span>
        <div>
          <div className="to-act-name">
            {p.name} <span className="muted">to act</span>
          </div>
          <div className="to-act-meta">
            Stack <b>{fmt(g, p.stack)}</b> · {toCall ? (
              <>
                To call <b className="gold">{fmt(g, Math.min(toCall, p.stack))}</b>
              </>
            ) : (
              'Nothing to call'
            )}
          </div>
        </div>
      </div>

      <div className="act-buttons">
        <button className="btn btn-danger" onClick={() => mutate((x) => act(x, { type: 'fold' }))}>
          Fold
        </button>
        {toCall === 0 ? (
          <button className="btn btn-cyan" onClick={() => mutate((x) => act(x, { type: 'check' }))}>
            Check
          </button>
        ) : (
          <button className="btn btn-cyan" onClick={() => mutate((x) => act(x, { type: 'call' }))}>
            {toCall >= p.stack ? `Call all-in ${fmt(g, p.stack)}` : `Call ${fmt(g, toCall)}`}
          </button>
        )}
        <button className="btn btn-allin" disabled={p.stack === 0 || (!othersCanAct && toCall === 0)} onClick={() => mutate((x) => act(x, { type: 'allin' }))}>
          All-in
        </button>
      </div>

      {canRaise && max > minTo && (
        <div className="raise-box">
          <div className="presets">
            {presets.map((ps) => (
              <button key={ps.l} className="chip-btn" onClick={() => setTo(clamp(ps.v))}>
                {ps.l}
              </button>
            ))}
          </div>
          <div className="raise-row">
            <input type="range" min={minTo} max={max} step={Math.max(1, Math.min(g.settings.sb, g.settings.bb))} value={to} onChange={(e) => setTo(clamp(Number(e.target.value)))} />
            <input className="raise-input" inputMode="numeric" value={to} onChange={(e) => setTo(Math.floor(Number(e.target.value) || 0))} onBlur={() => setTo(clamp(to))} />
          </div>
          <button className="btn btn-primary block" onClick={() => mutate((x) => act(x, to >= max ? { type: 'allin' } : { type: 'raise', to: clamp(to) }))}>
            {to >= max ? `All-in ${fmt(g, max)}` : `${verb} ${fmt(g, clamp(to))}`}
          </button>
        </div>
      )}
    </div>
  );
}

function Showdown({ g, mutate }: { g: Game; mutate: Mutate }) {
  const h = g.hand!;
  const pots = useMemo(() => computePots(h), [h]);
  const [sel, setSel] = useState<string[][]>(() => pots.map((p) => (p.eligible.length === 1 ? [...p.eligible] : [])));
  const toggle = (i: number, id: string) =>
    setSel((s) => {
      const next = s.map((x) => [...x]);
      const cur = next[i];
      next[i] = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
      // convenience: same winner automatically picked for the side pots they're eligible for
      if (i === 0 && !cur.includes(id)) pots.forEach((p, j) => j > 0 && next[j].length === 0 && p.eligible.includes(id) && next[j].push(id));
      return next;
    });
  const ready = sel.every((s) => s.length > 0);
  return (
    <div className="panel action-panel">
      <h2 className="panel-title">🃏 Showdown — who won?</h2>
      <p className="hint">Players show cards. Tap the winner of each pot. Tap 2+ players to split a pot (tie).</p>
      {pots.map((pot, i) => (
        <div key={i} className="pot-pick">
          <div className="pot-pick-head">
            <b>{pots.length === 1 ? 'Pot' : i === 0 ? 'Main pot' : `Side pot ${i}`}</b>
            <span className="gold">{fmt(g, pot.amount)}</span>
          </div>
          {pot.eligible.length === 1 ? (
            <p className="hint">Only {nameOf(g, pot.eligible[0])} is in this pot — chips go back to them.</p>
          ) : (
            <div className="pick-row">
              {pot.eligible.map((id) => {
                const p = byId(g, id);
                const on = sel[i].includes(id);
                return (
                  <button key={id} className={`pick ${on ? 'on' : ''}`} style={{ ['--c' as string]: p.color }} onClick={() => toggle(i, id)}>
                    <Avatar p={p} size={26} /> {p.name}
                    {on && sel[i].length > 1 && <small> split</small>}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ))}
      <button className="btn btn-primary btn-lg block" disabled={!ready} onClick={() => mutate((x) => resolveShowdown(x, sel))}>
        Award pot{pots.length > 1 ? 's' : ''}
      </button>
    </div>
  );
}

function Activity({ g }: { g: Game }) {
  const [open, setOpen] = useState(false);
  const items = g.log.slice(0, open ? 60 : 6);
  return (
    <div className="panel activity">
      <div className="panel-title row between">
        <span>Activity</span>
        <button className="link" onClick={() => setOpen(!open)}>
          {open ? 'Less' : 'More'}
        </button>
      </div>
      <ul>
        {items.map((l) => (
          <li key={l.id} className={`log-${l.kind}`}>
            <time>{new Date(l.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time>
            {l.text}
          </li>
        ))}
      </ul>
    </div>
  );
}
