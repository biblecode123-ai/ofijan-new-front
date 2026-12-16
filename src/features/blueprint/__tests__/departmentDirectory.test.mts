import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDepartmentGroups,
  departmentDisplayName,
  departmentExamCount,
  departmentGroupCounts,
  departmentMonogram,
  matchesDepartmentQuery,
} from '../departmentDirectory.ts';

// Colleges mirror the backend's placeholder data on purpose: grouping must
// ignore them (Economics is not a medicine department).
const depts = [
  { id: 1, name: 'Computer Science', abbreviation: 'CS', college: { name: 'College of Computing' }, exams_count: 29 },
  {
    id: 2,
    name: 'Civil Engineering',
    abbreviation: null,
    college: { name: 'College of Engineering' },
    exams_count: 3,
    exams: [
      { id: 1, category_id: 5 },
      { id: 2, category_id: 5 },
      { id: 3, category_id: 8 },
    ],
  },
  { id: 3, name: 'Biology', college: null },
  { id: 4, name: 'Economics', college: { name: 'College of Medicine' }, exams_count: 16 },
  { id: 5, name: 'Chemical Engineering', college: { name: 'College of Engineering' } },
  { id: 6, name: 'English Language and Literature ', college: { name: 'College of Computing' } },
];

test('departmentExamCount counts only Exit Exam exams when the list is embedded', () => {
  assert.equal(departmentExamCount(depts[0]), 29);
  assert.equal(departmentExamCount(depts[1]), 2);
  assert.equal(departmentExamCount(depts[2]), 0);
});

test('departmentDisplayName trims stray spaces', () => {
  assert.equal(departmentDisplayName(depts[5]), 'English Language and Literature');
});

test('departmentMonogram uses a short abbreviation or the initials', () => {
  assert.equal(departmentMonogram(depts[0]), 'CS');
  assert.equal(departmentMonogram(depts[1]), 'CE');
  assert.equal(departmentMonogram({ name: 'Accounting and Finance' }), 'AF');
  assert.equal(departmentMonogram({ name: 'Biology', abbreviation: 'BIOLOGY-DEPT' }), 'B');
});

test('matchesDepartmentQuery searches name, abbreviation and field', () => {
  assert.equal(matchesDepartmentQuery(depts[0], 'cs'), true);
  assert.equal(matchesDepartmentQuery(depts[1], 'engineering'), true);
  assert.equal(matchesDepartmentQuery(depts[3], 'business'), true);
  assert.equal(matchesDepartmentQuery(depts[3], 'medicine'), false);
  assert.equal(matchesDepartmentQuery(depts[2], '  '), true);
});

test('buildDepartmentGroups groups by field in the hub order, ignoring colleges', () => {
  const groups = buildDepartmentGroups(depts, '');
  assert.deepEqual(groups.map((g) => g.name), [
    'Business and economics',
    'Computing and IT',
    'Engineering and architecture',
    'Natural and computational sciences',
    'Social sciences and humanities',
  ]);
  assert.deepEqual(groups[2].departments.map((d) => d.name), ['Chemical Engineering', 'Civil Engineering']);
});

test('buildDepartmentGroups applies the query and the group filter', () => {
  assert.deepEqual(buildDepartmentGroups(depts, 'civil').map((g) => g.name), ['Engineering and architecture']);
  const onlyEng = buildDepartmentGroups(depts, '', 'Engineering and architecture');
  assert.equal(onlyEng.length, 1);
  assert.equal(onlyEng[0].departments.length, 2);
});

test('departmentGroupCounts lists each group with its size', () => {
  assert.deepEqual(departmentGroupCounts(depts).map((g) => g.count), [1, 1, 2, 1, 1]);
});
