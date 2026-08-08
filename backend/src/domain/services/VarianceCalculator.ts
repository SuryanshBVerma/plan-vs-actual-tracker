export interface VarianceInput {
  plan: number;
  actual: number | null;
}

export interface VarianceResult {
  plan: number;
  actual: number | null;
  variance: number | null;
  variancePct: number | null;
}

export class VarianceCalculator {
  calculate({ plan, actual }: VarianceInput): VarianceResult {
    if (actual === null) {
      return { plan, actual: null, variance: null, variancePct: null };
    }

    const variance = actual - plan;
    const variancePct = plan === 0 ? null : (variance / plan) * 100;

    return { plan, actual, variance, variancePct };
  }
}
