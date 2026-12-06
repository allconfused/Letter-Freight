import assert from 'node:assert/strict';
import { test } from 'node:test';
import { shifts } from '../game/routes.js';
import { checkDispatch, inboundWords, matchingSlots, newRun, tradeLetters } from '../game/exchange.js';

for (const [shift, { name, routes }] of shifts.entries()) {
  test(`${name} has exactly one valid exchange per route and resolves each carry`, () => {
    const run = newRun(shift);
    for (const route of routes) {
      const input = inboundWords(run, route);
      const possibilities = [];
      for (let a = 0; a < input[0].length; a += 1) {
        for (let b = 0; b < input[1].length; b += 1) {
          if (checkDispatch(tradeLetters(input, [a, b]), route).every(Boolean)) possibilities.push([a, b]);
        }
      }
      assert.deepEqual(possibilities, [matchingSlots(input, route.outbound)], route.station);
      for (const [row, word] of route.outbound.entries()) {
        assert.equal(word.length, input[row].length);
        assert.equal([...word].filter((letter, index) => letter !== input[row][index]).length, 1);
        assert.ok(route.clues[row].trim());
      }
      run.history.push({ words: route.outbound });
    }
  });
}

test('partial selections leave inbound words unchanged', () => {
  assert.deepEqual(tradeLetters(['COAT', 'BELL'], [0, null]), ['COAT', 'BELL']);
});

test('dispatch feedback distinguishes a single correct word', () => {
  assert.deepEqual(checkDispatch(['BOAT', 'CABL'], shifts[0].routes[0]), [true, false]);
});
