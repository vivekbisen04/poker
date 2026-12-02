import { useCallback, useEffect, useState } from 'react';
import type { Game } from './lib/types';
import { Icon, type IconName } from './components/Icons';
import { Setup } from './components/Setup';
import { TableView } from './components/TableView';
import { PlayersView } from './components/PlayersView';
import { SettleView } from './components/SettleView';
import { RulesView } from './components/RulesView';
import { GuideView } from './components/GuideView';
import { ExitModal, JoinModal, Modal, RebuyModal } from './components/Modals';

export type Tab = 'table' | 'players' | 'settle' | 'rules' | 'guide';
export type ModalState = { type: 'join' } | { type: 'rebuy'; id: string } | { type: 'exit'; id: string } | { type: 'newGame' } | null;
export type Mutate = (fn: (g: Game) => unknown, okMsg?: string) => boolean;

const KEY = 'pcc.game.v1';
const HKEY = 'pcc.history.v1';
const load = <T,>(k: string, d: T): T => {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : d;
  } catch {
    return d;
  }
};

const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'table', label: 'Table', icon: 'table' },
  { id: 'players', label: 'Players', icon: 'players' },
  { id: 'settle', label: 'Settle', icon: 'money' },
  { id: 'rules', label: 'Rules', icon: 'rules' },
  { id: 'guide', label: 'How to Play', icon: 'help' },
];

export default function App() {
  const [game, setGame] = useState<Game | null>(() => load(KEY, null));
  const [history, setHistory] = useState<Game[]>(() => load(HKEY, []));
  const [tab, setTab] = useState<Tab>(() => TABS.find((t) => t.id === location.hash.slice(1))?.id ?? 'table');
  const [modal, setModal] = useState<ModalState>(null);
  const [toast, setToast] = useState<{ msg: string; kind: 'ok' | 'err'; k: number } | null>(null);

  useEffect(() => {
    if (game) localStorage.setItem(KEY, JSON.stringify(game));
    else localStorage.removeItem(KEY);
  }, [game]);
  useEffect(() => {
    localStorage.setItem(HKEY, JSON.stringify(history));
  }, [history]);
  useEffect(() => {
    const onHash = () => {
      const t = TABS.find((x) => x.id === location.hash.slice(1));
      if (t) setTab(t.id);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  useEffect(() => {
    if (location.hash.slice(1) !== tab) window.history.pushState(null, '', `#${tab}`);
    window.scrollTo({ top: 0 });
  }, [tab]);

  const notify = useCallback((msg: string, kind: 'ok' | 'err' = 'ok') => setToast({ msg, kind, k: Date.now() }), []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const mutate: Mutate = (fn, okMsg) => {
    if (!game) return false;
    const next = structuredClone(game);
    try {
      fn(next);
    } catch (e) {
      notify((e as Error).message, 'err');
      return false;
    }
    setHistory((h) => [...h.slice(-39), game]);
    setGame(next);
    if (okMsg) notify(okMsg);
    return true;
  };

  const undo = () => {
    const prev = history[history.length - 1];
    if (!prev) return;
    setHistory((h) => h.slice(0, -1));
    setGame(prev);
    notify('Undone');
  };

  const start = (g: Game) => {
    setHistory([]);
    setGame(g);
    setTab('table');
  };

  const needsGame = (tab === 'table' || tab === 'players' || tab === 'settle') && !game;

  return (
    <div className="app">
      <header className="topbar">
        <button className="brand" onClick={() => setTab('table')}>
          <span className="brand-chip" aria-hidden>
            ♠
          </span>
          <span className="brand-text">
            <b>POKER</b>
            <small>CHIP CIRCLE</small>
          </span>
        </button>
        <nav className="tabs desktop-only">
          {TABS.map((t) => (
            <button key={t.id} className={`tab ${tab === t.id ? 'on' : ''}`} onClick={() => setTab(t.id)}>
              <Icon name={t.icon} /> {t.label}
            </button>
          ))}
        </nav>
        <div className="top-actions">
          {game && (
            <>
              <button className="btn btn-ghost btn-sm" onClick={undo} disabled={!history.length} title="Undo last action">
                <Icon name="undo" /> <span className="hide-xs">Undo</span>
              </button>
              <button className="btn btn-ghost btn-sm" onClick={() => setModal({ type: 'newGame' })} title="New game">
                <Icon name="plus" /> <span className="hide-xs">New</span>
              </button>
            </>
          )}
        </div>
      </header>

      <main className="main">
        {needsGame ? (
          <Setup onStart={start} goGuide={() => setTab('guide')} />
        ) : tab === 'table' ? (
          <TableView g={game!} mutate={mutate} setModal={setModal} setTab={setTab} />
        ) : tab === 'players' ? (
          <PlayersView g={game!} mutate={mutate} setModal={setModal} />
        ) : tab === 'settle' ? (
          <SettleView g={game!} mutate={mutate} notify={notify} onNew={() => setModal({ type: 'newGame' })} />
        ) : tab === 'rules' ? (
          <RulesView />
        ) : (
          <GuideView />
        )}
      </main>

      <nav className="bottom-nav mobile-only">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>
            <Icon name={t.icon} />
            <span>{t.id === 'guide' ? 'Guide' : t.label}</span>
          </button>
        ))}
      </nav>

      {game && modal?.type === 'join' && <JoinModal g={game} mutate={mutate} close={() => setModal(null)} />}
      {game && modal?.type === 'rebuy' && <RebuyModal g={game} id={modal.id} mutate={mutate} close={() => setModal(null)} />}
      {game && modal?.type === 'exit' && <ExitModal g={game} id={modal.id} mutate={mutate} close={() => setModal(null)} />}
      {modal?.type === 'newGame' && (
        <Modal title="Start a new game?" close={() => setModal(null)}>
          <p className="muted">The current table, stacks and settlement will be cleared from this device. Settle up first (Settle tab) if money is still owed.</p>
          <div className="row gap end">
            <button className="btn btn-ghost" onClick={() => setModal(null)}>
              Cancel
            </button>
            <button
              className="btn btn-danger"
              onClick={() => {
                setGame(null);
                setHistory([]);
                setModal(null);
                setTab('table');
              }}
            >
              Clear & start new
            </button>
          </div>
        </Modal>
      )}

      {toast && (
        <div key={toast.k} className={`toast ${toast.kind}`} role="status">
          {toast.msg}
        </div>
      )}
    </div>
  );
}
