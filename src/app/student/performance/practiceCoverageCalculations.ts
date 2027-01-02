export function nextCoverageMilestone(answered: number): number {
  const count = Math.max(0, Math.floor(Number(answered) || 0));
  if (count < 50) return 50;
  if (count < 100) return 100;
  if (count < 250) return 250;
  if (count < 500) return 500;
  return (Math.floor(count / 500) + 1) * 500;
}

export function formatCoveragePercentage(value: number): string {
  const percentage = Math.max(0, Number(value) || 0);
  if (percentage > 0 && percentage < 0.1) return 'Less than 0.1%';
  return percentage.toFixed(percentage < 10 ? 1 : 0) + '%';
}

export function calculateCoverage(answered: number, eligible: number) {
  const safeEligible = Math.max(0, Math.floor(Number(eligible) || 0));
  const safeAnswered = Math.min(safeEligible, Math.max(0, Math.floor(Number(answered) || 0)));
  const percentage = safeEligible > 0 ? (safeAnswered / safeEligible) * 100 : null;
  const milestone = nextCoverageMilestone(safeAnswered);
  return {
    answered: safeAnswered,
    eligible: safeEligible,
    percentage,
    percentageLabel: percentage === null ? 'Not available' : formatCoveragePercentage(percentage),
    nextMilestone: milestone,
    remainingToMilestone: Math.max(0, milestone - safeAnswered),
  };
}
