import { test } from 'node:test';
import assert from 'node:assert/strict';
import { answerSegments, verdictTally, matchOptionIndex, optionKey, optionIndexForKey } from './gameScreen.ts';

test('answerSegments marks answered, current and remaining questions', () => {
  const segs = answerSegments([10, 11, 12, 13], { 10: { verdict: 'correct' }, 11: { verdict: 'unknown' } }, 2);
  assert.deepEqual(segs, ['correct', 'unknown', 'current', 'todo']);
});

test('answerSegments keeps the verdict for an answered current question', () => {
  const segs = answerSegments([10, 11], { 11: { verdict: 'wrong' } }, 1);
  assert.deepEqual(segs, ['todo', 'wrong']);
});

test('verdictTally counts answered questions', () => {
  assert.deepEqual(verdictTally(['correct', 'wrong', 'correct', 'unknown', 'current', 'todo']), {
    correct: 2,
    wrong: 1,
    unknown: 1,
    answered: 4,
  });
});

test('matchOptionIndex ignores case and spacing', () => {
  assert.equal(matchOptionIndex('  Addis  ababa', ['Gondar', 'Addis Ababa', 'Harar']), 1);
});

test('matchOptionIndex gives -1 for no match, empty or duplicate matches', () => {
  assert.equal(matchOptionIndex('Dire Dawa', ['Gondar', 'Harar']), -1);
  assert.equal(matchOptionIndex('', ['Gondar']), -1);
  assert.equal(matchOptionIndex(null, ['Gondar']), -1);
  assert.equal(matchOptionIndex('true', ['true', 'True']), -1);
});

test('optionKey letters options', () => {
  assert.equal(optionKey(0), 'A');
  assert.equal(optionKey(3), 'D');
  assert.equal(optionKey(26), '27');
});

test('optionIndexForKey maps letters and digits within range', () => {
  assert.equal(optionIndexForKey('b', 4), 1);
  assert.equal(optionIndexForKey('C', 4), 2);
  assert.equal(optionIndexForKey('1', 4), 0);
  assert.equal(optionIndexForKey('e', 4), -1);
  assert.equal(optionIndexForKey('5', 4), -1);
  assert.equal(optionIndexForKey('Enter', 4), -1);
  assert.equal(optionIndexForKey('0', 4), -1);
});
