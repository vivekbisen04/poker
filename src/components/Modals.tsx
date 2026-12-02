import { useEffect, useState, type ReactNode } from 'react';
import type { Mutate } from '../App';
import { addPlayer, byId, exitPlayer, fmt, inLiveHand, nameOf, rebuy } from '../lib/engine';
import { exitSettlementPreview, netOf, outstandingOf, settleExitNow } from '../lib/settlement';
import type { Game } from '../lib/types';
import { Avatar } from './TableView';

export function Modal({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [close]);
  return (
    <div className="modal-bg" onClick={close}>
      <div className="modal" role="dialog" aria-modal aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="x" onClick={close} aria-label="Close">
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function AmountPicker({ g, value, onChange }: { g: Game; value: number; onChange: (n: number) => void }) {
  const b = g.settings.buyIn;
  return (
    <>
      <div className="seg wrap">
        {[b / 2, b, b * 2].filter((v) => Number.isInteger(v) && v > 0).map((v) => (
          <button key={v} type="button" className={value === v ? 'on' : ''} onClick={() => onChange(v)}>
            {fmt(g, v)}
          </button>
        ))}
      </div>
      <input inputMode="numeric" value={value || ''} onChange={(e) => onChange(Math.max(0, Math.floor(Number(e.target.value) || 0)))} />
    </>
  );
}

export function JoinModal({ g, mutate, close }: { g: Game; mutate: Mutate; close: () => void }) {
  const [name, setName] = useState('');
  const [amt, setAmt] = useState(g.settings.buyIn);
  const submit = () => mutate((x) => addPlayer(x, name, amt), `${name.trim()} joined the table`) && close();
  return (
    <Modal title="Join the table" close={close}>
      <label className="field">
        <span>Name</span>
        <input autoFocus value={name} maxLength={16} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submit()} />
      </label>
      <div className="field">
        <span>Buy-in</span>
        <AmountPicker g={g} value={amt} onChange={setAmt} />
      </div>
      <ul className="rule-list small">
        <li>Takes the next seat clockwise (change it in Players).</li>
        {g.hand && <li>A hand is running — they’ll be dealt in from the next hand.</li>}
        <li>Their buy-in is added to the money pool and counted in the final settlement.</li>
      </ul>
      <button className="btn btn-primary block" onClick={submit}>
        Join with {fmt(g, amt)}
      </button>
    </Modal>
  );
}

export function RebuyModal({ g, id, mutate, close }: { g: Game; id: string; mutate: Mutate; close: () => void }) {
  const p = byId(g, id);
  const [amt, setAmt] = useState(g.settings.buyIn);
  return (
    <Modal title={`Rebuy · ${p.name}`} close={close}>
      <p className="muted">
        Current stack {fmt(g, p.stack)} · total bought in {fmt(g, p.buyIn)}
      </p>
      <div className="field">
        <span>Add chips</span>
        <AmountPicker g={g} value={amt} onChange={setAmt} />
      </div>
      <button className="btn btn-gold block" onClick={() => mutate((x) => rebuy(x, id, amt), `${p.name} +${fmt(g, amt)}`) && close()}>
        Add {fmt(g, amt)}
      </button>
    </Modal>
  );
}

export function ExitModal({ g, id, mutate, close }: { g: Game; id: string; mutate: Mutate; close: () => void }) {
  const p = byId(g, id);
  const live = inLiveHand(g, id);

  // Step 2: player has left → offer to settle right away
  if (p.status === 'left') {
    const bal = outstandingOf(g, p);
    const preview = g.hand ? [] : exitSettlementPreview(g, id);
    const covered = preview.reduce((a, s) => a + s.amount, 0);
    return (
      <Modal title={`${p.name} left the table`} close={close}>
        <div className="exit-summary">
          <Avatar p={p} size={48} />
          <div>
            <div>
              In <b>{fmt(g, p.buyIn)}</b> · Out <b>{fmt(g, p.cashedOut)}</b>
            </div>
            <div className={`big ${netOf(p) >= 0 ? 'pos' : 'neg'}`}>
              {netOf(p) >= 0 ? '+' : ''}
              {fmt(g, netOf(p))}
            </div>
          </div>
        </div>
        {bal === 0 ? (
          <p className="muted">Nothing to settle — {p.name} is square. 👌</p>
        ) : g.hand ? (
          <p className="muted">A hand is in progress, so other stacks aren’t final. Settle {p.name} from the Settle tab after this hand, or leave it for the end.</p>
        ) : (
          <>
            <p className="muted">
              {bal > 0 ? `${p.name} should receive ${fmt(g, bal)}.` : `${p.name} owes ${fmt(g, -bal)}.`} Settle now, based on everyone’s current stacks:
            </p>
            <ul className="transfer-list">
              {preview.map((s, i) => (
                <li key={i}>
                  <b>{nameOf(g, s.from)}</b> <span className="arrow">pays →</span> <b>{nameOf(g, s.to)}</b> <span className="gold">{fmt(g, s.amount)}</span>
                </li>
              ))}
            </ul>
            {covered < Math.abs(bal) && <p className="hint">{fmt(g, Math.abs(bal) - covered)} can’t be matched right now and stays in the final settlement.</p>}
            <div className="row gap end wrap">
              <button className="btn btn-ghost" onClick={close}>
                Settle at the end
              </button>
              {preview.length > 0 && (
                <button className="btn btn-primary" onClick={() => mutate((x) => settleExitNow(x, id), 'Exit settled & recorded') && close()}>
                  Paid — record it
                </button>
              )}
            </div>
          </>
        )}
      </Modal>
    );
  }

  return (
    <Modal title={`${p.name} is leaving`} close={close}>
      <div className="exit-summary">
        <Avatar p={p} size={48} />
        <div>
          <div>
            Stack <b>{fmt(g, p.stack)}</b> · In <b>{fmt(g, p.buyIn)}</b>
          </div>
          <div className={`big ${netOf(p) >= 0 ? 'pos' : 'neg'}`}>
            {netOf(p) >= 0 ? '+' : ''}
            {fmt(g, netOf(p))}
          </div>
        </div>
      </div>
      {live ? (
        <>
          <p className="muted">{p.name} is still in the current hand. Chips already in the pot stay in the pot.</p>
          <div className="row gap end wrap">
            <button className="btn btn-ghost" onClick={() => mutate((x) => exitPlayer(x, id), `${p.name} leaves after this hand`) && close()}>
              Leave after this hand
            </button>
            <button className="btn btn-danger" onClick={() => mutate((x) => exitPlayer(x, id, 'foldNow'))}>
              Fold & leave now
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="muted">
            {p.name} cashes out <b>{fmt(g, p.stack)}</b> in chips. Next you can settle their money with the remaining players.
          </p>
          <div className="row gap end">
            <button className="btn btn-ghost" onClick={close}>
              Cancel
            </button>
            <button className="btn btn-danger" onClick={() => mutate((x) => exitPlayer(x, id))}>
              Cash out & leave
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}
