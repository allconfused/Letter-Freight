export function tradeLetters(words, slots) {
  if (slots.some(slot => slot === null)) return words;
  const [a, b] = slots;
  const [upper, lower] = words;
  return [
    upper.slice(0, a) + lower[b] + upper.slice(a + 1),
    lower.slice(0, b) + upper[a] + lower.slice(b + 1),
  ];
}

export function matchingSlots(inbound, outbound) {
  return inbound.map((word, row) => [...word].findIndex((letter, slot) => letter !== outbound[row][slot]));
}

export function newRun(shift) {
  return { shift, routeIndex: 0, history: [], slots: [null, null], misses: 0, hints: 0, phase: 'loading' };
}

export function inboundWords(run, route) {
  return route.inbound.map(word => word ?? run.history.at(-1).words[0]);
}

export function checkDispatch(preview, route) {
  return preview.map((word, row) => word === route.outbound[row]);
}
