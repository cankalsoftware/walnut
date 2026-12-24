/**
 * Content: Single DRY validation contract for walnut harvest lot & orchard soil moisture percentages.
 * Shared across Expo mobile (`app/`, `src/`), Convex (`convex/`), and Node unit tests.
 */

export const HARVEST_MOISTURE_MIN_PCT = 0;
export const HARVEST_MOISTURE_MAX_PCT = 100;
export const HARVEST_MOISTURE_DRY_SAFE_MAX_PCT = 8;
export const HARVEST_MOISTURE_MOLD_RISK_PCT = 10;

export const SOIL_MOISTURE_MIN_PCT = 0;
export const SOIL_MOISTURE_MAX_PCT = 100;
export const SOIL_MOISTURE_DRY_ALERT_PCT = 55;
export const SOIL_MOISTURE_SATURATED_ALERT_PCT = 76;

export type HarvestStorageMoistureBand = 'dry_safe' | 'borderline' | 'mold_risk';
export type SoilMoistureBand = 'dry' | 'optimal' | 'saturated';

export type HarvestMoistureValidationResult =
  | {
      valid: true;
      value: number;
      storageBand: HarvestStorageMoistureBand;
    }
  | {
      valid: false;
      error: string;
    };

export interface SoilMoistureValidationResult {
  valid: boolean;
  band?: SoilMoistureBand;
  error?: string;
}

export function validateHarvestMoisturePct(
  value: number
): HarvestMoistureValidationResult {
  if (!Number.isFinite(value)) {
    return {
      valid: false,
      error: 'Harvest moisture percentage must be a finite number.',
    };
  }
  if (value <= HARVEST_MOISTURE_MIN_PCT || value > HARVEST_MOISTURE_MAX_PCT) {
    return {
      valid: false,
      error: `Harvest moisture percentage must be between >${HARVEST_MOISTURE_MIN_PCT}% and ${HARVEST_MOISTURE_MAX_PCT}%.`,
    };
  }

  let storageBand: HarvestStorageMoistureBand = 'dry_safe';
  if (value > HARVEST_MOISTURE_MOLD_RISK_PCT) {
    storageBand = 'mold_risk';
  } else if (value > HARVEST_MOISTURE_DRY_SAFE_MAX_PCT) {
    storageBand = 'borderline';
  }

  return {
    valid: true,
    value,
    storageBand,
  };
}

export function parseOptionalHarvestMoistureInput(
  raw: string | number | undefined | null
): { value?: number; error?: string; storageBand?: HarvestStorageMoistureBand } {
  if (raw === undefined || raw === null) {
    return { value: undefined };
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) {
      return { value: undefined };
    }
    const parsed = Number(trimmed);
    const result = validateHarvestMoisturePct(parsed);
    if (!result.valid) {
      return { error: result.error };
    }
    return { value: result.value, storageBand: result.storageBand };
  }

  const result = validateHarvestMoisturePct(raw);
  if (!result.valid) {
    return { error: result.error };
  }
  return { value: result.value, storageBand: result.storageBand };
}

export function assertValidOptionalHarvestMoisturePct(
  value: unknown,
  errorPrefix: string = 'PERMANENT_VALIDATION'
): number | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (typeof value !== 'number') {
    throw new Error(
      `${errorPrefix}: moisturePct must be a valid number between >${HARVEST_MOISTURE_MIN_PCT} and ${HARVEST_MOISTURE_MAX_PCT}.`
    );
  }
  const result = validateHarvestMoisturePct(value);
  if (!result.valid) {
    throw new Error(`${errorPrefix}: ${result.error}`);
  }
  return result.value;
}

export function validateSoilMoisturePct(
  value: number
): SoilMoistureValidationResult {
  if (
    !Number.isFinite(value) ||
    value < SOIL_MOISTURE_MIN_PCT ||
    value > SOIL_MOISTURE_MAX_PCT
  ) {
    return {
      valid: false,
      error: `Soil moisture percentage must be between ${SOIL_MOISTURE_MIN_PCT}% and ${SOIL_MOISTURE_MAX_PCT}%.`,
    };
  }

  let band: SoilMoistureBand = 'optimal';
  if (value <= SOIL_MOISTURE_DRY_ALERT_PCT) {
    band = 'dry';
  } else if (value >= SOIL_MOISTURE_SATURATED_ALERT_PCT) {
    band = 'saturated';
  }

  return { valid: true, band };
}
