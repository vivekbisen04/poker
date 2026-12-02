export function GuideView() {
  return (
    <div className="page doc">
      <div className="page-head">
        <div>
          <h1>How to Play with the App</h1>
          <p className="muted">
            Play with a <b>real deck of cards</b>. The app replaces the chips: it tracks stacks, blinds, every bet, side pots and the money at the end. One person (usually the dealer) runs it on their phone.
          </p>
        </div>
      </div>

      <section className="panel doc-sec">
        <h2>Quick start</h2>
        <ol className="guide-steps">
          <li>
            <h3>Open a table</h3>
            <p>Set the buy-in and blinds, then add players in the order they sit, going clockwise. Everyone starts with the buy-in as chips. 1 chip = 1 unit of money.</p>
          </li>
          <li>
            <h3>Deal a hand</h3>
            <p>
              Tap <b>Deal Hand</b>. The app moves the dealer button (D) and posts the small and big blinds. Now deal 2 real cards to each player.
            </p>
          </li>
          <li>
            <h3>Enter each action</h3>
            <p>
              The glowing seat is the player whose turn it is. Tap what they do: <b>Fold, Check/Call, Raise</b> (slider or ½-pot / pot presets) or <b>All-in</b>. When a betting round ends, the app moves to the Flop, Turn and River. Deal those cards on the real table.
            </p>
          </li>
          <li>
            <h3>Showdown</h3>
            <p>
              If everyone else folds, the pot is awarded automatically. Otherwise players show their cards and you tap the winner of each pot. Tap two or more players to <b>split</b>. Side pots are worked out for you.
            </p>
          </li>
          <li>
            <h3>Made a mistake?</h3>
            <p>
              Tap <b>Undo</b> at the top. It steps back one action at a time (last 40 actions).
            </p>
          </li>
        </ol>
      </section>

      <section className="panel doc-sec">
        <h2>Joining the game</h2>
        <ul className="rule-list">
          <li>
            Tap <b>Join</b> (Table or Players tab), enter a name and buy-in. They take the next seat. Move them to their real seat with ↑↓ between hands.
          </li>
          <li>If a hand is running, they wait and are dealt in from the next hand.</li>
          <li>
            <b>Rebuy / top-up:</b> anyone can add chips between hands. A busted player gets a <b>Rebuy</b> prompt. Every rebuy is added to that player’s total money in.
          </li>
          <li>
            <b>Coming back:</b> a player who left can re-join with the same name. Their earlier result is kept, so the settlement stays correct.
          </li>
        </ul>
      </section>

      <section className="panel doc-sec">
        <h2>Leaving the game</h2>
        <ul className="rule-list">
          <li>
            Tap <b>Exit</b> on the player. Between hands they <b>cash out</b> their whole stack.
          </li>
          <li>
            If they’re still in a hand, choose <b>Leave after this hand</b> (they finish the hand and leave automatically), or <b>Fold & leave now</b> (chips already bet stay in the pot).
          </li>
          <li>After leaving, the app shows their result and offers two choices:</li>
        </ul>
        <div className="two-col">
          <div className="callout">
            <b>Settle now</b>
            <p>
              Paid straight away, using everyone’s <i>current</i> stacks. A winner leaving is paid by the players who are down the most right now. A loser leaving pays the players who are up the most. Tap <b>Paid — record it</b> and the payment is remembered.
            </p>
          </div>
          <div className="callout">
            <b>Settle at the end</b>
            <p>The player’s result is frozen and included in the final who-pays-whom list. They can be paid later, even after they’ve gone home.</p>
          </div>
        </div>
      </section>

      <section className="panel doc-sec">
        <h2>How the money works</h2>
        <div className="formula">
          <div>
            <small>Net result</small>
            <b>Chips at the end − Money put in</b>
          </div>
          <div>
            <small>Still owed</small>
            <b>Net + payments made − payments received</b>
          </div>
        </div>
        <ul className="rule-list">
          <li>
            <b>Money put in</b> = first buy-in + every rebuy.
          </li>
          <li>
            <b>Chips at the end</b> = stack on the table (or what they cashed out when they left).
          </li>
          <li>All nets always add up to zero. The Settle tab’s “Chips accounted ✓” check confirms nothing went missing.</li>
          <li>
            There is no bank: players pay each other directly, using the <b>fewest payments possible</b> (the biggest loser pays the biggest winner first, and so on).
          </li>
        </ul>
      </section>

      <section className="panel doc-sec">
        <h2>Worked example</h2>
        <p className="muted">Buy-in ₹500. Chirag busted and re-bought once.</p>
        <div className="table-scroll">
          <table className="sheet">
            <thead>
              <tr>
                <th>Player</th>
                <th>Put in</th>
                <th>Chips at end</th>
                <th>Net</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Asha</td>
                <td>₹500</td>
                <td>₹1,200</td>
                <td className="pos">+₹700</td>
              </tr>
              <tr>
                <td>Bilal</td>
                <td>₹500</td>
                <td>₹300</td>
                <td className="neg">-₹200</td>
              </tr>
              <tr>
                <td>Chirag</td>
                <td>₹1,000</td>
                <td>₹0</td>
                <td className="neg">-₹1,000</td>
              </tr>
              <tr>
                <td>Divya</td>
                <td>₹500</td>
                <td>₹1,000</td>
                <td className="pos">+₹500</td>
              </tr>
            </tbody>
          </table>
        </div>
        <ul className="transfer-list">
          <li>
            <b>Chirag</b> <span className="arrow">pays →</span> <b>Asha</b> <span className="gold">₹700</span>
          </li>
          <li>
            <b>Chirag</b> <span className="arrow">pays →</span> <b>Divya</b> <span className="gold">₹300</span>
          </li>
          <li>
            <b>Bilal</b> <span className="arrow">pays →</span> <b>Divya</b> <span className="gold">₹200</span>
          </li>
        </ul>
        <p className="hint">
          3 payments instead of up to 6. If Divya had left early and settled with “Settle now” (Chirag pays her ₹500 then), the final list would only show what’s left: Chirag → Asha ₹500, Bilal → Asha ₹200.
        </p>
      </section>

      <section className="panel doc-sec">
        <h2>Ending the game</h2>
        <ol className="rule-list">
          <li>Finish the current hand.</li>
          <li>
            Go to <b>Settle</b> and tap <b>End game & finalize</b>.
          </li>
          <li>
            Tap <b>Share / copy</b> to send the who-pays-whom list to your group chat.
          </li>
          <li>
            As each payment is made, tap <b>Paid</b> until it says everyone is square. 🎉
          </li>
        </ol>
        <p className="hint">Your game is saved in this browser. Closing the tab or refreshing is safe. Clearing browser data deletes it.</p>
      </section>
    </div>
  );
}
