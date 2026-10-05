// Sweep production exams: which exams return 200 but zero questions?
import { readFileSync } from 'node:fs';

const TOK = readFileSync('tok.txt', 'utf8').trim();
const API = 'https://2019api.ofijan.com';
const H = { Authorization: `Bearer ${TOK}`, Accept: 'application/json' };

const jget = async (url) => {
  const r = await fetch(url, { headers: H });
  let body = null;
  try { body = await r.json(); } catch {}
  return { status: r.status, body };
};

// 1. Collect exam ids from the public list (multiple pages).
const ids = new Map();
for (let page = 1; page <= 5; page++) {
  const { status, body } = await jget(`${API}/api/exams/public?page=${page}`);
  if (status !== 200) { console.log(`list page ${page} -> ${status}`); break; }
  const list = body?.data || body?.exams || (Array.isArray(body) ? body : []);
  if (!Array.isArray(list) || list.length === 0) break;
  for (const e of list) ids.set(Number(e.id), e);
  if (list.length < 10) break;
}
console.log(`collected ${ids.size} exams from public list`);

// 2. For each exam: authed questions + exam meta.
const rows = [];
for (const id of ids.keys()) {
  const [q, m] = await Promise.all([
    jget(`${API}/api/v1/exams/${id}/questions`),
    jget(`${API}/api/v1/exams/${id}`),
  ]);
  let count = -1;
  if (q.status === 200 && q.body) {
    const arr = q.body.questions || q.body.data?.questions || (Array.isArray(q.body.data) ? q.body.data : (Array.isArray(q.body) ? q.body : null));
    count = Array.isArray(arr) ? arr.length : -2;
  }
  const exam = m.body?.data || m.body?.exam || m.body || {};
  rows.push({
    id,
    qStatus: q.status,
    qErr: q.status !== 200 ? String(q.body?.message || q.body?.error || '').slice(0, 60) : '',
    count,
    title: String(exam.exam_title || exam.name || '').slice(0, 45),
    dept: exam.department_id ?? 'null',
    premium: exam.is_premium ?? '?',
    metaStatus: m.status,
  });
}

console.table(rows);
const bad = rows.filter((r) => r.count === 0 || r.count === -2 || (r.qStatus !== 200 && r.qStatus !== 403));
console.log('SUSPECT exams (empty/error questions):', JSON.stringify(bad, null, 2));
