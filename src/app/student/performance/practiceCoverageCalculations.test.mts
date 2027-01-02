import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateCoverage, formatCoveragePercentage, nextCoverageMilestone } from './practiceCoverageCalculations.ts';

test('coverage uses distinct answered count and clamps to eligible inventory', () => {
  assert.deepEqual(calculateCoverage(12, 100), {
    answered: 12, eligible: 100, percentage: 12, percentageLabel: '12.0%',
    nextMilestone: 50, remainingToMilestone: 38,
  });
  assert.equal(calculateCoverage(150, 100).answered, 100);
});

test('tiny non-zero coverage is labelled less than 0.1 percent', () => {
  assert.equal(formatCoveragePercentage(0.001), 'Less than 0.1%');
  assert.equal(formatCoveragePercentage(0), '0.0%');
});

test('milestones progress through 50, 100, 250, 500 and then every 500', () => {
  assert.deepEqual([0, 49, 50, 99, 100, 249, 250, 499, 500, 999, 1000].map(nextCoverageMilestone),
    [50, 50, 100, 100, 250, 250, 500, 500, 1000, 1000, 1500]);
});

test('no eligible questions has no percentage and no false division', () => {
  const result = calculateCoverage(0, 0);
  assert.equal(result.percentage, null);
  assert.equal(result.percentageLabel, 'Not available');
});
