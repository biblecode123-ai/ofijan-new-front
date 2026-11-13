// Rate-limit-safe probe of the exams the student dashboard shows.
// exam-content throttle = 10/min (per user id for v1, per IP for unversioned).
// We space questions requests ~7s apart and only hit the v1 bucket.
import { readFileSync } from 'node:fs';

const TOK = readFileSync('tok.txt', 'utf8').trim();
const API = 'https://2019api.ofijan.com';
const H = { Authorization: `Bearer ${TOK}`, Accept: 'application/json' };

const jget = async (url, headers = H) => {
  const r = await fetch(url, { headers });
  let body = null;
  try { body = await r.json(); } catch {}
  return { status: r.status, body };
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 1. The student dashboard's exam source: public list page 1 (+2, +3).
const ids = [];
for (const page of [1]) {
  const { status, body } = await jget(`${API}/api/exams/public?page=${page}`);
  if (status !== 200) { console.log(`list p${page} -> ${status}`); break; }
  const list = body?.data || body?.exams || (Array.isArray(body) ? body : []);
  for (const e of list) ids.push(Number(e.id));
  if (!Array.isArray(list) || list.length < 5) break;
}
const uniq = [...new Set(ids)];
console.log(`probing ${uniq.length} exams:`, uniq.join(','));

const rows = [];
for (const id of uniq) {
  const meta = await jget(`${API}/api/exams/public/${id}`);
  const m = meta.body?.exam || meta.body?.data || meta.body || {};
  const q = await jget(`${API}/api/v1/exams/${id}/questions`);
  let count = -1, qshape = '';
  if (q.status === 200 && q.body) {
    const arr = q.body.questions || q.body.data?.questions ||
      (Array.isArray(q.body.data) ? q.body.data : (Array.isArray(q.body) ? q.body : null));
    count = Array.isArray(arr) ? arr.length : -2;
    qshape = count === -2 ? Object.keys(q.body).slice(0, 6).join('|') : '';
  }
  rows.push({
    id,
    metaStatus: meta.status,
    title: String(m.exam_title || m.name || '').slice(0, 42),
    dept: m.department_id ?? 'null',
    premium: m.is_premium ?? '?',
    listCount: m.total_questions_count ?? m.question_count ?? '?',
    qStatus: q.status,
    qMsg: q.status !== 200 ? String(q.body?.message || '').slice(0, 30) : '',
    count,
    qshape,
  });
  await sleep(7000);
}

console.table(rows);
const bad = rows.filter((r) => r.qStatus === 200 && (r.count === 0 || r.count === -2));
console.log('EMPTY/UNEXTRACTABLE (bare "No questions" candidates):', JSON.stringify(bad, null, 2));
