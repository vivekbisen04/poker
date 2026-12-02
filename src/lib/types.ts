export type Stage = 'preflop' | 'flop' | 'turn' | 'river' | 'showdown';

export interface Settings {
  name: string;
  currency: string;
  buyIn: number;
  sb: number;
  bb: number;
}

export interface Player {
  id: string;
  name: string;
  color: string;
  /** chips currently on the table */
  stack: number;
  /** total money put in (initial buy-in + rebuys) */
  buyIn: number;
  /** total chips taken off the table when leaving */
  cashedOut: number;
  status: 'active' | 'left';
  leaveAfterHand?: boolean;
  joinedAt: number;
  leftAt?: number;
}

/** A real-money payment between two players (recorded at exit or at final settlement). */
export interface Transfer {
  id: string;
  from: string;
  to: string;
  amount: number;
  at: number;
  reason: string;
}

export interface Hand {
  number: number;
  dealerId: string;
  sbId: string;
  bbId: string;
  /** seat order of players dealt into this hand */
  order: string[];
  stage: Stage;
  /** bets in the current betting round */
  bets: Record<string, number>;
  /** total chips put in during this hand */
  contributed: Record<string, number>;
  folded: string[];
  allIn: string[];
  needsToAct: string[];
  toAct: string | null;
  currentBet: number;
  minRaise: number;
}

export interface LogEntry {
  id: string;
  at: number;
  text: string;
  kind: 'action' | 'system' | 'win' | 'money';
}

export interface HandResult {
  handNumber: number;
  winners: { id: string; amount: number }[];
  uncontested: boolean;
}

export interface Game {
  id: string;
  settings: Settings;
  players: Player[];
  hand: Hand | null;
  handCount: number;
  lastDealerId: string | null;
  transfers: Transfer[];
  log: LogEntry[];
  createdAt: number;
  ended: boolean;
  lastResult?: HandResult;
}

export interface Pot {
  amount: number;
  eligible: string[];
}

export type Action =
  | { type: 'fold' }
  | { type: 'check' }
  | { type: 'call' }
  | { type: 'raise'; to: number }
  | { type: 'allin' };
