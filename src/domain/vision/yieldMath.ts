/**
 * Content: Pure whole-tree walnut yield estimation math (zero UI or ML runtime imports).
 */

import type {
  CanopyDensity,
  CanopyQuadrant,
} from './YieldInferencePort';

export const DEFAULT_OCCLUSION_MULTIPLIERS: Record<CanopyDensity, number> = {
  open: 1.25,
  standard: 1.55,
  dense: 1.85,
};

export interface TreeYieldEstimateResult {
  rawSum: number;
  capturedQuadrants: number;
  occlusionFactor: number;
  estimatedTotalNuts: number;
  estimatedWeightKg: number;
}

/**
 * Computes whole-tree walnut yield from captured canopy quadrants
 * applying perimeter overlap reduction (0.85) and canopy density occlusion multiplier.
 */
export function calculateTreeYieldEstimate(
  quadrantCounts: Record<CanopyQuadrant, number>,
  canopyDensity: CanopyDensity = 'standard',
  avgNutWeightGrams: number = 12.5,
  occlusionMultipliers: Partial<
    Record<CanopyDensity, number>
  > = DEFAULT_OCCLUSION_MULTIPLIERS
): TreeYieldEstimateResult {
  const rawSum =
    quadrantCounts.North +
    quadrantCounts.East +
    quadrantCounts.South +
    quadrantCounts.West;

  const capturedQuadrants = Object.values(quadrantCounts).filter(
    (c) => c > 0
  ).length;
  // If user only scanned 1-3 sides, extrapolate proportionally to 4 sides
  const normalizedFourSideCount =
    capturedQuadrants > 0 ? (rawSum / capturedQuadrants) * 4 : 0;

  const overlapFactor = 0.85;
  const occlusionFactor =
    occlusionMultipliers[canopyDensity] ??
    DEFAULT_OCCLUSION_MULTIPLIERS[canopyDensity] ??
    1.55;

  const estimatedTotalNuts = Math.round(
    normalizedFourSideCount * overlapFactor * occlusionFactor
  );
  const estimatedWeightKg = Number(
    ((estimatedTotalNuts * avgNutWeightGrams) / 1000).toFixed(2)
  );

  return {
    rawSum,
    capturedQuadrants,
    occlusionFactor,
    estimatedTotalNuts,
    estimatedWeightKg,
  };
}
