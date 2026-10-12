import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BLUEPRINT_DEPARTMENT_IDS,
  KNOWN_BLUEPRINT_DEPARTMENT_IDS,
  hasDepartmentBlueprint,
} from '../constants.ts';

test('hasDepartmentBlueprint returns true for valid blueprint departments', () => {
  // Test notable departments that have blueprints
  assert.equal(hasDepartmentBlueprint(1), true); // Computer Science
  assert.equal(hasDepartmentBlueprint(2), true); // Civil Engineering
  assert.equal(hasDepartmentBlueprint(10), true); // Economics
  assert.equal(hasDepartmentBlueprint(29), true); // Medicine
  assert.equal(hasDepartmentBlueprint(820), true); // Afan Oromo and Literature
  assert.equal(hasDepartmentBlueprint('1'), true); // string representation
});

test('hasDepartmentBlueprint returns false for departments without blueprints', () => {
  assert.equal(hasDepartmentBlueprint(50), false); // Dept 50 has no blueprint
  assert.equal(hasDepartmentBlueprint(9999), false);
  assert.equal(hasDepartmentBlueprint(null), false);
  assert.equal(hasDepartmentBlueprint(undefined), false);
  assert.equal(hasDepartmentBlueprint('invalid'), false);
});

test('filter strictly excludes departments without blueprints', () => {
  const sampleDepartments = [
    { id: 1, name: 'Computer Science' },
    { id: 50, name: 'Department Without Blueprint' },
    { id: 2, name: 'Civil Engineering' },
    { id: 999, name: 'Nonexistent Dept' },
  ];

  const filtered = sampleDepartments.filter((d) => hasDepartmentBlueprint(d.id));

  assert.equal(filtered.length, 2);
  assert.deepEqual(filtered.map((d) => d.id), [1, 2]);
});

test('BLUEPRINT_DEPARTMENT_IDS is frozen and matches KNOWN_BLUEPRINT_DEPARTMENT_IDS size', () => {
  assert.equal(BLUEPRINT_DEPARTMENT_IDS.length, 91);
  assert.equal(KNOWN_BLUEPRINT_DEPARTMENT_IDS.size, 91);
  assert.equal(Object.isFrozen(BLUEPRINT_DEPARTMENT_IDS), true);
});
