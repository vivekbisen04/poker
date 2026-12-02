import { useState } from 'react';
import { createGame } from '../lib/engine';
import type { Game } from '../lib/types';
import { Icon } from './Icons';

const CURRENCIES = ['₹', '$', '€', '£', '🪙'];

export function Setup({ onStart, goGuide }: { onStart: (g: Game) => void; goGuide: () => void }) {
  const [name, setName] = useState('Friday Night Hold’em');
  const [currency, setCurrency] = useState('₹');
  const [buyIn, setBuyIn] = useState(1000);
  const [sb, setSb] = useState(10);
  const [bb, setBb] = useState(20);
  const [players, setPlayers] = useState<string[]>(['', '', '', '']);
  const [err, setErr] = useState('');

  const submit = () => {
    const names = players.map((p) => p.trim()).filter(Boolean);
    const lower = names.map((n) => n.toLowerCase());
    if (names.length < 2) return setErr('Add at least 2 players');
    if (names.length > 10) return setErr('Max 10 players at a table');
    if (new Set(lower).size !== names.length) return setErr('Player names must be unique');
    if (!(buyIn > 0 && sb > 0 && bb >= sb)) return setErr('Check buy-in and blinds (big blind ≥ small blind)');
    if (bb > buyIn) return setErr('Big blind can’t be more than the buy-in');
    onStart(createGame({ name: name.trim() || 'Poker Night', currency, buyIn, sb, bb }, names));
  };

  const num = (v: string) => Math.max(0, Math.floor(Number(v) || 0));

  return (
    <div className="setup">
      <section className="hero">
        <div className="hero-cards" aria-hidden>
          <span className="pcard red">A♥</span>
          <span className="pcard">A♠</span>
        </div>
        <h1>
          Deal the <span className="neon">cards.</span>
          <br />
          We’ll track the <span className="gold">chips.</span>
        </h1>
        <p className="muted">
          Texas Hold’em chip tracker for home games. Blinds, bets, side pots, players joining & leaving, and a clean <b>who-pays-whom</b> settlement at the end.
        </p>
        <button className="btn btn-ghost btn-sm" onClick={goGuide}>
          <Icon name="help" /> How it works
        </button>
      </section>

      <section className="panel setup-form">
        <h2 className="panel-title">New Table</h2>
        <label className="field">
          <span>Game name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} />
        </label>
        <div className="field">
          <span>Currency</span>
          <div className="seg">
            {CURRENCIES.map((c) => (
              <button key={c} className={currency === c ? 'on' : ''} onClick={() => setCurrency(c)} type="button">
                {c}
              </button>
            ))}
          </div>
        </div>
        <div className="grid3">
          <label className="field">
            <span>Buy-in</span>
            <input inputMode="numeric" value={buyIn || ''} onChange={(e) => setBuyIn(num(e.target.value))} />
          </label>
          <label className="field">
            <span>Small blind</span>
            <input inputMode="numeric" value={sb || ''} onChange={(e) => setSb(num(e.target.value))} />
          </label>
          <label className="field">
            <span>Big blind</span>
            <input inputMode="numeric" value={bb || ''} onChange={(e) => setBb(num(e.target.value))} />
          </label>
        </div>
        <p className="hint">Tip: a buy-in of 50–100 big blinds plays well. Current: {bb ? Math.floor(buyIn / bb) : 0} BB.</p>

        <div className="field">
          <span>Players · in seat order (clockwise)</span>
          <div className="player-inputs">
            {players.map((p, i) => (
              <div key={i} className="pin">
                <em>{i + 1}</em>
                <input
                  placeholder={`Player ${i + 1}`}
                  value={p}
                  maxLength={16}
                  onChange={(e) => setPlayers(players.map((x, j) => (j === i ? e.target.value : x)))}
                />
                {players.length > 2 && (
                  <button className="x" onClick={() => setPlayers(players.filter((_, j) => j !== i))} aria-label="Remove">
                    ×
                  </button>
                )}
              </div>
            ))}
          </div>
          {players.length < 10 && (
            <button className="btn btn-ghost btn-sm" onClick={() => setPlayers([...players, ''])}>
              <Icon name="plus" /> Add seat
            </button>
          )}
        </div>
        {err && <p className="error">{err}</p>}
        <button className="btn btn-primary btn-lg block" onClick={submit}>
          ♠ Open the table
        </button>
        <p className="hint center">Everything is saved on this device only. No sign-up.</p>
      </section>
    </div>
  );
}
