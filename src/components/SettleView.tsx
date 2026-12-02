import type { Mutate } from '../App';
import { chipCheck, fmt, nameOf, potTotal } from '../lib/engine';
import { finalSettlement, netOf, outstandingOf, paidBy, receivedBy, recordTransfers, settleExitNow, settlementText } from '../lib/settlement';
import type { Game } from '../lib/types';
import { Icon } from './Icons';
import { Avatar } from './TableView';

interface Props {
  g: Game;
  mutate: Mutate;
  notify: (m: string, k?: 'ok' | 'err') => void;
  onNew: () => void;
}

export function SettleView({ g, mutate, notify, onNew }: Props) {
  const list = finalSettlement(g);
  const check = chipCheck(g);
  const rows = [...g.players].sort((a, b) => netOf(b) - netOf(a));
  const text = settlementText(g, list);

  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        notify('Settlement copied — paste it in your group chat');
      }
    } catch {
      /* user cancelled */
    }
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Settlement</h1>
          <p className="muted">
            {g.ended ? 'Final numbers. Pay up and mark each payment done.' : 'Live numbers based on current stacks. They become final when you end the game.'}
          </p>
        </div>
      </div>

      {g.hand && (
        <div className="notice">
          Hand #{g.hand.number} is in progress — {fmt(g, potTotal(g.hand))} is in the pot and not counted below. Finish the hand for exact numbers.
        </div>
      )}

      <div className="stat-grid">
        <div className="stat">
          <span>Total bought in</span>
          <b>{fmt(g, check.totalIn)}</b>
        </div>
        <div className="stat">
          <span>Chips accounted</span>
          <b className={check.ok ? 'pos' : 'neg'}>
            {fmt(g, check.onTable)} {check.ok ? '✓' : '✗'}
          </b>
        </div>
        <div className="stat">
          <span>Hands played</span>
          <b>{g.handCount}</b>
        </div>
        <div className="stat">
          <span>Payments left</span>
          <b className="gold">{list.length}</b>
        </div>
      </div>

      <section className="panel">
        <h2 className="panel-title">Who pays whom</h2>
        {list.length === 0 ? (
          <p className="muted center">Everyone is square. 🎉</p>
        ) : (
          <ul className="transfer-list big">
            {list.map((s, i) => (
              <li key={i}>
                <span className="tx-party">
                  <Avatar p={g.players.find((p) => p.id === s.from)!} size={30} /> <b>{nameOf(g, s.from)}</b>
                </span>
                <span className="arrow">pays →</span>
                <span className="tx-party">
                  <Avatar p={g.players.find((p) => p.id === s.to)!} size={30} /> <b>{nameOf(g, s.to)}</b>
                </span>
                <span className="gold tx-amt">{fmt(g, s.amount)}</span>
                {g.ended && (
                  <button className="btn btn-ghost btn-sm" onClick={() => mutate((x) => recordTransfers(x, [s], 'final settlement'), 'Marked as paid')}>
                    <Icon name="check" /> Paid
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        <p className="hint">Fewest possible payments: the biggest loser pays the biggest winner first. Payments already made at player exits are deducted.</p>
        <div className="row gap wrap">
          <button className="btn btn-ghost" onClick={share}>
            <Icon name="share" /> Share / copy
          </button>
          {!g.ended ? (
            <button
              className="btn btn-primary"
              disabled={!!g.hand}
              title={g.hand ? 'Finish the current hand first' : ''}
              onClick={() =>
                mutate((x) => {
                  x.ended = true;
                  x.log.unshift({ id: String(Date.now()), at: Date.now(), text: 'Game ended — final settlement locked', kind: 'system' });
                }, 'Game ended')
              }
            >
              End game & finalize
            </button>
          ) : (
            <button className="btn btn-gold" onClick={onNew}>
              <Icon name="plus" /> New game
            </button>
          )}
        </div>
      </section>

      <section className="panel">
        <h2 className="panel-title">Balance sheet</h2>
        <div className="table-scroll">
          <table className="sheet">
            <thead>
              <tr>
                <th>Player</th>
                <th>In</th>
                <th>Chips</th>
                <th>Net</th>
                <th>Paid / Rcvd</th>
                <th>Still owed</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => {
                const net = netOf(p);
                const out = outstandingOf(g, p);
                const paid = paidBy(g, p.id);
                const rec = receivedBy(g, p.id);
                return (
                  <tr key={p.id} className={p.status === 'left' ? 'dim' : ''}>
                    <td>
                      <span className="row gap-s">
                        <Avatar p={p} size={24} /> {p.name}
                        {p.status === 'left' && <span className="tag">left</span>}
                      </span>
                    </td>
                    <td>{fmt(g, p.buyIn)}</td>
                    <td>{fmt(g, p.stack + p.cashedOut)}</td>
                    <td className={net > 0 ? 'pos' : net < 0 ? 'neg' : ''}>
                      {net > 0 ? '+' : ''}
                      {fmt(g, net)}
                    </td>
                    <td className="muted">{paid || rec ? `${paid ? '−' + fmt(g, paid) : ''}${paid && rec ? ' / ' : ''}${rec ? '+' + fmt(g, rec) : ''}` : '—'}</td>
                    <td>
                      {out === 0 ? (
                        <span className="muted">square</span>
                      ) : (
                        <span className={out > 0 ? 'pos' : 'neg'}>{out > 0 ? `gets ${fmt(g, out)}` : `pays ${fmt(g, -out)}`}</span>
                      )}
                      {p.status === 'left' && out !== 0 && !g.ended && (
                        <button className="link" disabled={!!g.hand} onClick={() => mutate((x) => settleExitNow(x, p.id), `${p.name} settled`)}>
                          settle now
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {g.transfers.length > 0 && (
        <section className="panel">
          <h2 className="panel-title">Payments recorded</h2>
          <ul className="transfer-list">
            {g.transfers.map((t) => (
              <li key={t.id}>
                <Icon name="check" /> <b>{nameOf(g, t.from)}</b> <span className="arrow">paid →</span> <b>{nameOf(g, t.to)}</b> <span className="gold">{fmt(g, t.amount)}</span>
                <span className="hint">{t.reason}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
