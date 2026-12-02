import type { Mutate, ModalState } from '../App';
import { cancelExit, fmt, inLiveHand, movePlayer } from '../lib/engine';
import { netOf } from '../lib/settlement';
import type { Game } from '../lib/types';
import { Icon } from './Icons';
import { Avatar } from './TableView';

export function PlayersView({ g, mutate, setModal }: { g: Game; mutate: Mutate; setModal: (m: ModalState) => void }) {
  const active = g.players.filter((p) => p.status === 'active');
  const left = g.players.filter((p) => p.status === 'left');
  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Players</h1>
          <p className="muted">Seat order = clockwise order at the real table. Use ↑↓ between hands to fix seats.</p>
        </div>
        {!g.ended && (
          <button className="btn btn-gold" onClick={() => setModal({ type: 'join' })}>
            <Icon name="plus" /> Add player
          </button>
        )}
      </div>

      <div className="player-list">
        {active.map((p, i) => {
          const net = netOf(p);
          const live = inLiveHand(g, p.id);
          return (
            <div key={p.id} className="player-card" style={{ ['--c' as string]: p.color }}>
              <div className="pc-main">
                <Avatar p={p} size={44} />
                <div className="pc-info">
                  <div className="pc-name">
                    {p.name}
                    {live && <span className="tag">in hand</span>}
                    {p.leaveAfterHand && <span className="tag warn">leaving after hand</span>}
                  </div>
                  <div className="pc-stats">
                    <span>
                      Stack <b>{fmt(g, p.stack)}</b>
                    </span>
                    <span>
                      In <b>{fmt(g, p.buyIn)}</b>
                    </span>
                    <span className={net > 0 ? 'pos' : net < 0 ? 'neg' : ''}>
                      {net >= 0 ? '+' : ''}
                      {fmt(g, net)}
                    </span>
                  </div>
                </div>
              </div>
              {!g.ended && (
                <div className="pc-actions">
                  {!g.hand && (
                    <span className="seat-move">
                      <button className="icon-btn" disabled={i === 0} onClick={() => mutate((x) => movePlayer(x, p.id, -1))} aria-label="Move up">
                        <Icon name="up" />
                      </button>
                      <button className="icon-btn" disabled={i === active.length - 1} onClick={() => mutate((x) => movePlayer(x, p.id, 1))} aria-label="Move down">
                        <Icon name="down" />
                      </button>
                    </span>
                  )}
                  <button className="btn btn-ghost btn-sm" disabled={live} title={live ? 'Table stakes: add chips after the hand' : ''} onClick={() => setModal({ type: 'rebuy', id: p.id })}>
                    <Icon name="coins" /> Rebuy
                  </button>
                  {p.leaveAfterHand ? (
                    <button className="btn btn-ghost btn-sm" onClick={() => mutate((x) => cancelExit(x, p.id), 'Staying at the table')}>
                      Stay
                    </button>
                  ) : (
                    <button className="btn btn-danger-ghost btn-sm" onClick={() => setModal({ type: 'exit', id: p.id })}>
                      <Icon name="exit" /> Exit
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {left.length > 0 && (
        <>
          <h2 className="section-h">Left the table</h2>
          <div className="player-list">
            {left.map((p) => {
              const net = netOf(p);
              return (
                <div key={p.id} className="player-card left" style={{ ['--c' as string]: p.color }}>
                  <div className="pc-main">
                    <Avatar p={p} size={40} />
                    <div className="pc-info">
                      <div className="pc-name">{p.name}</div>
                      <div className="pc-stats">
                        <span>
                          Cashed out <b>{fmt(g, p.cashedOut)}</b>
                        </span>
                        <span>
                          In <b>{fmt(g, p.buyIn)}</b>
                        </span>
                        <span className={net > 0 ? 'pos' : net < 0 ? 'neg' : ''}>
                          {net >= 0 ? '+' : ''}
                          {fmt(g, net)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <p className="hint">To bring them back, use “Add player” with the same name.</p>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
