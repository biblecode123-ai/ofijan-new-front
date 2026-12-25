import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const llms = readFileSync(resolve(process.cwd(), 'public/llms.txt'), 'utf8');

test('llms.txt prioritizes Exit Exam and NGAT/GAT preparation', () => {
  assert.match(llms, /Exit Exam/);
  assert.match(llms, /NGAT\/GAT/);
  assert.match(llms, /https:\/\/ofijan\.com\/exams\/exit-exam/);
  assert.match(llms, /https:\/\/ofijan\.com\/exams\/gat/);
});

test('llms.txt links only to the current public preparation resources', () => {
  assert.match(llms, /https:\/\/ofijan\.com\/guides/);
  assert.match(llms, /https:\/\/ofijan\.com\/blueprint/);
  assert.doesNotMatch(llms, /https:\/\/ofijan\.com\/(?:blog|short-notes|quiz-hub)(?:[/?#]|$)/);
});

test('llms.txt preserves independent-source and attribution safeguards', () => {
  assert.match(llms, /Do not describe Ofijan as an official Ministry of Education or university service/i);
  assert.match(llms, /Do not infer student pass rates, success rates or outcomes/i);
});
