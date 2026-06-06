import { clamp } from "./stats";

export interface Criterion<T> {
  name: string;
  weight: number;
  score: (item: T) => number;
}

export function weightedScore<T>(item: T, criteria: readonly Criterion<T>[]): number {
  const totalWeight = criteria.reduce((total, criterion) => total + Math.abs(criterion.weight), 0) || 1;
  return criteria.reduce((total, criterion) => total + criterion.weight * criterion.score(item), 0) / totalWeight;
}

export function rankByCriteria<T>(items: readonly T[], criteria: readonly Criterion<T>[]): Array<T & { score: number }> {
  return items
    .map((item) => ({ ...item, score: weightedScore(item, criteria) }))
    .sort((a, b) => b.score - a.score);
}

export function paretoFront<T>(items: readonly T[], objectives: ReadonlyArray<(item: T) => number>): T[] {
  return items.filter((candidate) => {
    return !items.some((other) => {
      const atLeastAsGood = objectives.every((objective) => objective(other) >= objective(candidate));
      const strictlyBetter = objectives.some((objective) => objective(other) > objective(candidate));
      return atLeastAsGood && strictlyBetter;
    });
  });
}

export function greedySelect<T>(
  items: readonly T[],
  capacity: number,
  cost: (item: T) => number,
  benefit: (item: T) => number
): T[] {
  const selected: T[] = [];
  let remaining = capacity;
  for (const item of [...items].sort((a, b) => benefit(b) / cost(b) - benefit(a) / cost(a))) {
    const itemCost = cost(item);
    if (itemCost <= remaining) {
      selected.push(item);
      remaining -= itemCost;
    }
  }
  return selected;
}

export function proportionalAllocation<T extends { id: string }>(
  items: readonly T[],
  total: number,
  weight: (item: T) => number
): Array<T & { allocation: number }> {
  const weights = items.map((item) => Math.max(0, weight(item)));
  const totalWeight = weights.reduce((sum, value) => sum + value, 0);
  if (totalWeight === 0) {
    const equal = total / Math.max(items.length, 1);
    return items.map((item) => ({ ...item, allocation: equal }));
  }
  return items.map((item, index) => ({
    ...item,
    allocation: total * ((weights[index] ?? 0) / totalWeight)
  }));
}

export function bounded(value: number): number {
  return clamp(value, 0, 1);
}
