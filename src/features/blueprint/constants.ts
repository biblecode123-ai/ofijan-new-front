/**
 * Canonical department IDs that have official national exam blueprints.
 *
 * Sourced directly from the official MoE curriculum blueprint catalog
 * and ofijan-backend blueprint seeders. Used by the Next.js API proxy and
 * the blueprint department selector to guarantee that only departments
 * with actual blueprints are queried and rendered on /student/blueprint.
 */
export const BLUEPRINT_DEPARTMENT_IDS: readonly number[] = Object.freeze([
  820, 22, 848, 849, 821, 850, 822, 20, 823, 851, 819, 880, 881, 824, 59, 19,
  2, 1, 15, 85, 86, 826, 852, 10, 51, 827, 853, 828, 37, 96, 829, 830, 831,
  832, 833, 854, 855, 55, 834, 835, 856, 836, 4, 7, 818, 41, 857, 837, 838,
  839, 6, 825, 858, 840, 841, 46, 859, 29, 860, 32, 861, 26, 862, 31, 863,
  864, 865, 30, 18, 866, 867, 45, 842, 843, 27, 38, 844, 17, 868, 14, 869,
  845, 870, 846, 847, 871, 872, 873, 874, 875, 876,
]);

export const KNOWN_BLUEPRINT_DEPARTMENT_IDS = new Set<number>(BLUEPRINT_DEPARTMENT_IDS);

/**
 * Returns true if the department is verified to have an official blueprint.
 */
export function hasDepartmentBlueprint(id: number | string | null | undefined): boolean {
  if (id == null) return false;
  const num = Number(id);
  return !Number.isNaN(num) && KNOWN_BLUEPRINT_DEPARTMENT_IDS.has(num);
}
