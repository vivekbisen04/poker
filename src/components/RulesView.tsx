import { useState } from 'react';

export function Card({ c, dim }: { c: string; dim?: boolean }) {
  const suit = c.slice(-1);
  const rank = c.slice(0, -1);
  const red = suit === '♥' || suit === '♦';
  return (
    <span className={`mcard ${red ? 'red' : ''} ${dim ? 'dim' : ''}`}>
      <b>{rank}</b>
      <i>{suit}</i>
    </span>
  );
}

const HANDS: { name: string; cards: string[]; used: number; desc: string }[] = [
  { name: 'Royal Flush', cards: ['A♠', 'K♠', 'Q♠', 'J♠', '10♠'], used: 5, desc: 'A-K-Q-J-10, all the same suit. The best hand in poker.' },
  { name: 'Straight Flush', cards: ['9♥', '8♥', '7♥', '6♥', '5♥'], used: 5, desc: 'Five cards in a row, all the same suit.' },
  { name: 'Four of a Kind', cards: ['Q♣', 'Q♦', 'Q♥', 'Q♠', '7♦'], used: 4, desc: 'Four cards of the same rank. Also called “quads”.' },
  { name: 'Full House', cards: ['K♠', 'K♥', 'K♦', '4♣', '4♠'], used: 5, desc: 'Three of a kind plus a pair. Higher trips win first.' },
  { name: 'Flush', cards: ['A♦', 'J♦', '8♦', '6♦', '2♦'], used: 5, desc: 'Any five cards of the same suit, not in sequence.' },
  { name: 'Straight', cards: ['10♣', '9♦', '8♥', '7♠', '6♣'], used: 5, desc: 'Five cards in a row, mixed suits. Ace can be high (A-K-Q-J-10) or low (5-4-3-2-A).' },
  { name: 'Three of a Kind', cards: ['7♣', '7♦', '7♠', 'K♥', '2♠'], used: 3, desc: 'Three cards of the same rank. Also called “trips” or a “set”.' },
  { name: 'Two Pair', cards: ['J♥', 'J♣', '5♦', '5♠', 'A♣'], used: 4, desc: 'Two different pairs. The highest pair is compared first.' },
  { name: 'One Pair', cards: ['10♠', '10♥', 'A♦', '8♣', '4♥'], used: 2, desc: 'Two cards of the same rank.' },
  { name: 'High Card', cards: ['A♥', 'J♣', '8♦', '6♠', '3♣'], used: 1, desc: 'Nothing else? Highest card plays.' },
];

const SECTIONS = [
  { id: 'overview', label: 'Overview' },
  { id: 'rankings', label: 'Hand Rankings' },
  { id: 'flow', label: 'Hand Flow' },
  { id: 'betting', label: 'Betting' },
  { id: 'showdown', label: 'Showdown' },
  { id: 'allin', label: 'All-in & Side Pots' },
  { id: 'house', label: 'House Rules' },
  { id: 'glossary', label: 'Glossary' },
];

export function RulesView() {
  const [active, setActive] = useState('overview');
  const go = (id: string) => {
    setActive(id);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  return (
    <div className="page doc">
      <div className="page-head">
        <div>
          <h1>Texas Hold’em Rules</h1>
          <p className="muted">No-Limit Texas Hold’em is the poker you see online and on TV. These are the standard rules, written for a home game.</p>
        </div>
      </div>
      <nav className="doc-nav">
        {SECTIONS.map((s) => (
          <button key={s.id} className={active === s.id ? 'on' : ''} onClick={() => go(s.id)}>
            {s.label}
          </button>
        ))}
      </nav>

      <section id="overview" className="panel doc-sec">
        <h2>Overview</h2>
        <ul className="rule-list">
          <li>
            <b>Players:</b> 2–10, one standard 52-card deck, no jokers.
          </li>
          <li>
            <b>Goal:</b> win chips. You win a pot by having the <b>best five-card hand</b> at showdown, or by betting so that everyone else folds.
          </li>
          <li>
            Each player gets <b>2 private “hole” cards</b>. Up to <b>5 shared “community” cards</b> are dealt face up in the middle. You make your best 5-card hand from any combination of your 2 hole cards and the 5 community cards (you can use both, one, or none of your hole cards).
          </li>
          <li>
            <b>Suits are all equal.</b> They never break a tie.
          </li>
        </ul>
        <div className="example-hand">
          <div>
            <small>Your hole cards</small>
            <div className="cards-row">
              <Card c="A♠" />
              <Card c="K♠" />
            </div>
          </div>
          <div>
            <small>Board</small>
            <div className="cards-row">
              <Card c="Q♠" />
              <Card c="J♠" />
              <Card c="4♦" dim />
              <Card c="10♠" />
              <Card c="2♣" dim />
            </div>
          </div>
          <div className="example-res">
            = <b className="gold">Royal Flush</b>
          </div>
        </div>
      </section>

      <section id="rankings" className="panel doc-sec">
        <h2>Hand Rankings</h2>
        <p className="muted">Best to worst. A higher category always beats a lower one.</p>
        <ol className="rankings">
          {HANDS.map((h, i) => (
            <li key={h.name}>
              <span className="rank-no">{i + 1}</span>
              <div className="rank-body">
                <div className="rank-name">{h.name}</div>
                <div className="rank-desc">{h.desc}</div>
              </div>
              <div className="cards-row">
                {h.cards.map((c, j) => (
                  <Card key={c} c={c} dim={j >= h.used} />
                ))}
              </div>
            </li>
          ))}
        </ol>
        <h3>Breaking ties</h3>
        <ul className="rule-list">
          <li>Same hand type: compare the cards that make the hand, highest first (a pair of Kings beats a pair of Queens).</li>
          <li>
            Still tied: compare <b>kickers</b>, the remaining cards of the best five, highest first. Only 5 cards ever count. A 6th card never plays.
          </li>
          <li>
            If the best five cards are exactly equal, the pot is <b>split</b>. This often happens when the best hand is entirely on the board.
          </li>
          <li>In a 5-high straight (5-4-3-2-A, “the wheel”) the Ace counts low, so it is the lowest straight.</li>
        </ul>
      </section>

      <section id="flow" className="panel doc-sec">
        <h2>How a Hand Plays</h2>
        <ol className="steps">
          <li>
            <b>The button.</b> One player holds the dealer button (D). It moves one seat clockwise after every hand, so everyone gets the best (last-to-act) position in turn.
          </li>
          <li>
            <b>Blinds.</b> Before cards are dealt, the player to the left of the button posts the <b>small blind (SB)</b> and the next player posts the <b>big blind (BB)</b>. These forced bets give everyone something to play for.
          </li>
          <li>
            <b>Deal.</b> Starting left of the button, everyone gets 2 face-down cards, one at a time.
          </li>
          <li>
            <b>Pre-flop betting.</b> Starts with the player left of the big blind (“under the gun”) and goes clockwise. The big blind acts last and may check or raise if nobody raised.
          </li>
          <li>
            <b>The Flop.</b> Burn one card, deal 3 community cards. Betting round, starting with the first active player left of the button.
          </li>
          <li>
            <b>The Turn.</b> Burn one, deal a 4th community card. Betting round.
          </li>
          <li>
            <b>The River.</b> Burn one, deal the 5th community card. Final betting round.
          </li>
          <li>
            <b>Showdown.</b> If 2 or more players remain, cards are shown and the best hand wins the pot.
          </li>
        </ol>
        <div className="callout">
          <b>Heads-up (2 players):</b> the dealer posts the small blind and acts <b>first</b> pre-flop, but <b>last</b> on the flop, turn and river.
        </div>
      </section>

      <section id="betting" className="panel doc-sec">
        <h2>Betting</h2>
        <div className="action-grid">
          <div>
            <b>Check</b>
            <span>Pass without betting. Only allowed when nobody has bet this round.</span>
          </div>
          <div>
            <b>Bet</b>
            <span>Put chips in when nobody has bet yet. Minimum bet = big blind.</span>
          </div>
          <div>
            <b>Call</b>
            <span>Match the current bet.</span>
          </div>
          <div>
            <b>Raise</b>
            <span>Increase the bet. Must raise by at least the size of the last bet or raise.</span>
          </div>
          <div>
            <b>Fold</b>
            <span>Give up your cards and any claim to the pot.</span>
          </div>
          <div>
            <b>All-in</b>
            <span>Bet every chip you have in front of you.</span>
          </div>
        </div>
        <ul className="rule-list">
          <li>
            <b>No-Limit:</b> you may bet any amount up to everything in front of you, at any time it is your turn.
          </li>
          <li>
            <b>Minimum raise example:</b> blinds 10/20. A raises to 60 (a raise of 40). B’s minimum re-raise is to 100 (60 + 40).
          </li>
          <li>A betting round ends when every player still in has either folded, gone all-in, or put in the same amount, and everyone has had a chance to act.</li>
          <li>
            <b>Table stakes:</b> only chips on the table at the start of a hand play. You can’t add money mid-hand, and you can’t be forced out of a pot for lack of chips (see All-in).
          </li>
          <li>
            <b>Act in turn.</b> Acting out of turn is bad form and may be held to in a strict game.
          </li>
        </ul>
      </section>

      <section id="showdown" className="panel doc-sec">
        <h2>Showdown</h2>
        <ul className="rule-list">
          <li>If there was a bet on the river, the last player to bet or raise shows first. If everyone checked, the first player left of the button shows first.</li>
          <li>Others may show, or <b>muck</b> (throw away) a losing hand without showing.</li>
          <li>
            <b>Cards speak:</b> the hand on the table wins, whatever a player calls it. Show both cards to claim a pot.
          </li>
          <li>
            <b>Odd chips</b> in a split pot go to the first winner left of the button.
          </li>
        </ul>
      </section>

      <section id="allin" className="panel doc-sec">
        <h2>All-in & Side Pots</h2>
        <p>A player who goes all-in can only win, from each opponent, as much as they put in. Any extra betting goes into a <b>side pot</b> that only the players who put chips in it can win.</p>
        <div className="sidepot-ex">
          <div className="sp-players">
            <span>
              <b>Asha</b> all-in <b>300</b>
            </span>
            <span>
              <b>Bilal</b> all-in <b>1,000</b>
            </span>
            <span>
              <b>Chirag</b> calls <b>1,000</b>
            </span>
          </div>
          <div className="sp-pots">
            <div className="sp-pot">
              <small>Main pot</small>
              <b>900</b>
              <span>300 × 3 · Asha, Bilal, Chirag can win</span>
            </div>
            <div className="sp-pot side">
              <small>Side pot</small>
              <b>1,400</b>
              <span>700 × 2 · only Bilal, Chirag can win</span>
            </div>
          </div>
          <p className="hint">If Asha has the best hand she wins 900. The better hand of Bilal and Chirag wins the 1,400 side pot. The app works this out for you at showdown.</p>
        </div>
        <ul className="rule-list">
          <li>If nobody can call an all-in in full, the extra (uncalled) chips go straight back to the player who bet them.</li>
          <li>When everyone left is all-in, there is no more betting. The rest of the board is dealt and hands are shown.</li>
        </ul>
      </section>

      <section id="house" className="panel doc-sec">
        <h2>Common House Rules & Etiquette</h2>
        <ul className="rule-list">
          <li>
            <b>Misdeal:</b> if either of the first two cards is exposed, or a player gets the wrong number of cards, reshuffle and re-deal. The button doesn’t move.
          </li>
          <li>
            <b>Exposed card</b> during the deal (after the first two): it becomes the burn card and the deal continues.
          </li>
          <li>
            <b>String bets:</b> say your amount (“raise to 200”) or put the chips in with one motion. Saying it out loud binds you.
          </li>
          <li>
            <b>One player to a hand.</b> No showing cards or giving advice while a hand is live.
          </li>
          <li>
            <b>Rebuys</b> only between hands, and only when agreed by the table (a common cap is 3× the buy-in).
          </li>
          <li>
            <b>Leaving:</b> you can leave between hands with your chips. Many home games ask winners to say “last orbit” and play until the button passes them once more.
          </li>
          <li>Keep your chips visible and stacked so others can see roughly how much you have.</li>
        </ul>
      </section>

      <section id="glossary" className="panel doc-sec">
        <h2>Glossary</h2>
        <dl className="glossary">
          {[
            ['Board', 'The community cards in the middle.'],
            ['Button (D)', 'Marks the dealer position. Acts last after the flop.'],
            ['Blinds', 'Forced bets posted by the two players left of the button.'],
            ['UTG', '“Under the gun”: first to act pre-flop, left of the big blind.'],
            ['Kicker', 'Side card used to break ties between equal hands.'],
            ['Burn', 'Card dealt face-down and discarded before the flop, turn and river.'],
            ['Muck', 'Folded / discarded cards, or to throw your hand away.'],
            ['Nuts', 'The best possible hand given the board.'],
            ['Limp', 'Just call the big blind pre-flop instead of raising.'],
            ['3-bet', 'A re-raise over a raise (the blind counts as the first bet).'],
            ['Stack', 'The chips a player has in front of them.'],
            ['Orbit', 'One full trip of the button around the table.'],
          ].map(([t, d]) => (
            <div key={t}>
              <dt>{t}</dt>
              <dd>{d}</dd>
            </div>
          ))}
        </dl>
        <p className="hint">Based on the standard published rules of No-Limit Texas Hold’em (e.g. Robert’s Rules of Poker and the Poker TDA rules), simplified for home games.</p>
      </section>
    </div>
  );
}
