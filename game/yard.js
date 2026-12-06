import { shifts } from './routes.js';
import { checkDispatch, inboundWords, matchingSlots, newRun, tradeLetters } from './exchange.js';
import { playSignal } from './chimes.js';

const game = document.querySelector('#game');
const rules = document.querySelector('#rules');
const sound = document.querySelector('#sound');
let run = newRun(0);
let audible = false;
let route;
let inbound;
let view;
const labels = ['A', 'B'];

function play(kind) {
  if (audible) playSignal(kind);
}

function yardHeader() {
  const shift = shifts[run.shift];
  const stops = shift.routes.map(({ station }, index) => {
    const active = run.phase !== 'finished' && index === run.routeIndex;
    const passed = Boolean(run.history[index]);
    return `<li ${active ? 'aria-current="step"' : ''}><span class="node">${passed && !active ? '✓' : index + 1}</span><span>${station}</span></li>`;
  }).join('');
  return `
    <section class="hero" aria-labelledby="title">
      <div><div class="eyebrow">${run.phase === 'finished' ? 'LETTER FREIGHT' : 'THE EXCHANGE YARD'}</div>
      <h1 id="title">${run.phase === 'finished' ? 'Shift Report' : 'Letter Freight'}</h1>
      <p>${run.phase === 'finished' ? 'Manifest closed. The line is clear.' : 'Trade one letter. Deliver two new words.'}</p></div>
      <div class="shift-card"><span class="eyebrow">SHIFT ${String(run.shift + 1).padStart(2, '0')}</span><strong>${shift.name}</strong></div>
    </section>
    <ol class="route-map" aria-label="Stops on this shift">${stops}</ol>`;
}

function mountRoute(focus = false) {
  route = shifts[run.shift].routes[run.routeIndex];
  inbound = inboundWords(run, route);
  const rows = inbound.map((word, row) => `
    <div class="rail-row" role="group" aria-label="Parcel ${labels[row]}">
      <div class="slot-label">PARCEL ${labels[row]}<strong>${route.inbound[row] ? 'Inbound' : 'Through load'}</strong></div>
      <div class="track">${[...word].map((letter, slot) => `
        <button type="button" class="tile" data-row="${row}" data-slot="${slot}" aria-pressed="false">
          <small aria-hidden="true">${slot + 1}</small><span>${letter}</span>
        </button>`).join('')}</div>
    </div>`).join('');
  const clues = route.clues.map((clue, row) => `
    <div class="clue"><span aria-hidden="true">${labels[row]}</span><span>${clue}</span></div>`).join('');
  game.innerHTML = `${yardHeader()}
    <div class="workspace">
      <section class="board" aria-labelledby="station-title">
        <div class="board-head"><strong id="station-title" tabindex="-1">${route.station} Exchange</strong>
          <span class="route-id">ROUTE ${String(run.routeIndex + 1).padStart(2, '0')} / 05</span></div>
        ${rows}
        <div class="signal" role="status" aria-atomic="true"></div>
        <div class="actions">
          <button type="button" class="primary" id="dispatch"></button>
          <button type="button" class="secondary" id="clear">Clear</button>
          <button type="button" class="secondary" id="hint">Hint</button>
          <span class="control-note"><kbd>1–5</kbd> Pick &nbsp; <kbd>↵</kbd> Send &nbsp; <kbd>Esc</kbd> Clear</span>
        </div>
      </section>
      <aside class="manifest" aria-labelledby="manifest-title">
      <div class="eyebrow">DELIVERY MANIFEST</div><h2 id="manifest-title">Destination clues</h2>
        ${clues}
        <div class="preview"><div class="eyebrow" id="preview-label">OUTBOUND PREVIEW</div><strong id="preview"></strong></div>
        <p class="manifest-note">${route.inbound[0] === null ? 'Parcel A arrived from the last exchange. Keep it moving.' : 'Swap one tile from each parcel. Both words must match their clues.'}</p>
      </aside>
    </div>`;
  view = {
    tiles: [...game.querySelectorAll('.tile')],
    clues: [...game.querySelectorAll('.clue')],
    preview: game.querySelector('#preview'),
    previewLabel: game.querySelector('#preview-label'),
    signal: game.querySelector('.signal'),
    dispatch: game.querySelector('#dispatch'),
    clear: game.querySelector('#clear'),
    hint: game.querySelector('#hint'),
  };
  run.hintRow = null;
  run.matches = null;
  view.tiles.forEach(tile => tile.addEventListener('click', () => select(Number(tile.dataset.row), Number(tile.dataset.slot))));
  view.dispatch.addEventListener('click', dispatch);
  view.clear.addEventListener('click', clear);
  view.hint.addEventListener('click', hint);
  update();
  setSignal(route.inbound[0] === null ? `${inbound[0]} carried over. Select a tile in each parcel.` : 'Select a tile in each parcel to preview the trade.');
  if (focus) game.querySelector('#station-title').focus();
}

function setSignal(message, tone = '') {
  view.signal.dataset.tone = tone;
  view.signal.textContent = message;
}

function update() {
  const ready = run.slots.every(slot => slot !== null);
  const preview = tradeLetters(inbound, run.slots);
  const delivered = run.phase === 'delivered';
  const correct = matchingSlots(inbound, route.outbound);
  view.tiles.forEach(tile => {
    const { row, slot } = tile.dataset;
    const selected = run.slots[row] === Number(slot);
    const letter = (delivered ? preview : inbound)[row][slot];
    tile.setAttribute('aria-pressed', String(selected));
    tile.setAttribute('aria-label', `Parcel ${labels[row]}, slot ${Number(slot) + 1}, ${letter}`);
    tile.querySelector('span').textContent = letter;
    tile.classList.toggle('arrived', delivered);
    tile.classList.toggle('is-hint', !delivered && run.hintRow === Number(row) && correct[row] === Number(slot));
    if (delivered) tile.disabled = true;
  });
  view.clues.forEach((clue, row) => {
    clue.dataset.match = run.matches?.[row] ?? '';
    clue.firstElementChild.textContent = run.matches ? (run.matches[row] ? '✓' : '×') : labels[row];
  });
  view.previewLabel.textContent = delivered ? 'DELIVERED' : 'OUTBOUND PREVIEW';
  view.preview.innerHTML = preview.map((word, row) => (
    [...word].map((letter, slot) => ready && run.slots[row] === slot ? `<mark>${letter}</mark>` : letter).join('')
  )).join(' / ');
  view.dispatch.disabled = !ready;
  view.dispatch.textContent = delivered ? (run.routeIndex === shifts[run.shift].routes.length - 1 ? 'View shift report →' : 'Next route →') : 'Dispatch →';
  view.clear.hidden = delivered;
  view.hint.hidden = delivered;
}

function select(row, slot) {
  if (run.phase !== 'loading' || slot >= inbound[row].length) return;
  run.slots[row] = run.slots[row] === slot ? null : slot;
  run.matches = null;
  play('tile');
  update();
  const ready = run.slots.every(value => value !== null);
  const preview = tradeLetters(inbound, run.slots);
  if (ready) setSignal(`${preview[0]} and ${preview[1]} ready to dispatch.`);
  else if (run.slots.some(value => value !== null)) setSignal(`Now pick a tile in Parcel ${labels[run.slots.indexOf(null)]}.`);
  else setSignal('Select a tile in each parcel to preview the trade.');
}

function clear() {
  if (run.phase !== 'loading') return;
  run.slots = [null, null];
  run.matches = null;
  run.hintRow = null;
  play('clear');
  update();
  setSignal('Selection cleared. Choose any tile in Parcel A or B.');
}

function hint() {
  const correct = matchingSlots(inbound, route.outbound);
  const row = run.hints === 0 ? 0 : 1;
  const slot = correct[row];
  run.hints += 1;
  run.hintRow = row;
  run.matches = null;
  update();
  setSignal(`Hint: Parcel ${labels[row]} trades its ${inbound[row][slot]} in slot ${slot + 1}.`);
}

function dispatch() {
  if (run.phase === 'delivered') {
    if (run.routeIndex + 1 === shifts[run.shift].routes.length) return finish();
    run.routeIndex += 1;
    run.phase = 'loading';
    run.slots = [null, null];
    run.misses = 0;
    run.hints = 0;
    mountRoute(true);
    return;
  }
  if (run.slots.some(slot => slot === null)) {
    setSignal('Dispatch needs one selected tile in each parcel.');
    return;
  }
  const words = tradeLetters(inbound, run.slots);
  run.matches = checkDispatch(words, route);
  const [a, b] = run.matches;
  if (!a || !b) {
    run.misses += 1;
    play('reject');
    update();
    const message = a || b ? `Parcel ${a ? 'A fits. Recheck B.' : 'B fits. Recheck A.'}` : 'Neither word matches its clue. Try another trade.';
    setSignal(words.every((word, row) => word === inbound[row]) ? 'Those tiles carry the same letter. Try two different letters.' : message, 'error');
    return;
  }
  const clean = run.misses === 0 && run.hints === 0;
  run.history.push({ words, clean });
  run.phase = 'delivered';
  play('dispatch');
  update();
  const carry = shifts[run.shift].routes[run.routeIndex + 1]?.inbound[0] === null;
  setSignal(`${clean ? 'Clean seal!' : 'Delivered!'} ${carry ? `${words[0]} rides on to the next route.` : `${words[0]} and ${words[1]} delivered.`}`, 'success');
  view.dispatch.focus();
}

function finish() {
  run.phase = 'finished';
  const routes = shifts[run.shift].routes;
  const seals = run.history.filter(entry => entry.clean).length;
  const ledger = run.history.map(({ words, clean }, index) => `
    <li><span>${routes[index].station}</span><strong>${words.join(' / ')}</strong><span class="stamp ${clean ? '' : 'assist'}">${clean ? '✓ CLEAN' : '✓ DELIVERED'}</span></li>`).join('');
  game.innerHTML = `${yardHeader()}
    <div class="workspace">
      <section class="receipt" aria-labelledby="report-title">
        <div class="eyebrow">END OF SHIFT</div><h2 id="report-title" tabindex="-1">All freight delivered.</h2>
        <p>${seals === routes.length ? 'A spotless manifest. Every route earned a clean seal.' : 'Every parcel reached its destination.'}</p>
        <div class="tally"><div><strong>${run.history.length}/${routes.length}</strong><span class="eyebrow">ROUTES CLEARED</span></div>
        <div><strong>${seals}/${routes.length}</strong><span class="eyebrow">CLEAN SEALS</span></div></div>
        <div class="actions"><button id="next-shift" class="primary" type="button">Next shift →</button>
        <button id="replay" class="secondary" type="button">Replay this shift</button></div>
      </section>
      <aside class="manifest" aria-labelledby="ledger-title"><div class="eyebrow">SIGNED &amp; SEALED</div>
        <h2 id="ledger-title">Delivery ledger</h2><ul class="ledger">${ledger}</ul></aside>
    </div>`;
  game.querySelector('#report-title').focus();
  game.querySelector('#next-shift').addEventListener('click', () => start((run.shift + 1) % shifts.length));
  game.querySelector('#replay').addEventListener('click', () => start(run.shift));
}

function start(shift) {
  run = newRun(shift);
  mountRoute(true);
}

sound.addEventListener('click', () => {
  audible = !audible;
  sound.textContent = audible ? 'Sound on' : 'Sound off';
  sound.setAttribute('aria-pressed', String(audible));
  if (audible) play('tile');
});
document.querySelector('#help').addEventListener('click', () => rules.showModal());
document.addEventListener('keydown', event => {
  if (rules.open || run.phase === 'finished' || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.repeat && (event.key === 'Enter' || /^[1-5]$/.test(event.key))) {
    event.preventDefault();
    return;
  }
  if (event.key === 'Escape') clear();
  const focused = event.target;
  if (event.key === 'Enter' && (!(focused instanceof HTMLButtonElement) || focused === view.dispatch || focused.matches('.tile'))) {
    event.preventDefault();
    dispatch();
  }
  if (/^[1-5]$/.test(event.key) && run.phase === 'loading') {
    const replacing = run.slots.every(slot => slot !== null);
    const row = replacing ? 0 : run.slots.indexOf(null);
    const slot = Number(event.key) - 1;
    if (slot < inbound[row].length) {
      if (replacing) run.slots = [null, null];
      select(row, slot);
      if (document.activeElement instanceof HTMLButtonElement) document.activeElement.blur();
    } else {
      setSignal(`Parcel ${labels[row]} has ${inbound[row].length} slots. Choose a lower number.`);
    }
  }
});
mountRoute();
