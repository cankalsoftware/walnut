/**
 * Content: Pure zero-import application-side validators for WalnutIQ structured-output prompts.
 * Note: Provider constrained decoding ignores JSON Schema `minLength` and `maxLength`
 * keywords, so application code MUST enforce all length bounds, enum sets, and
 * `additionalProperties: false` checks before accepting model output.
 */

export interface LengthBound {
  readonly min: number;
  readonly max: number;
}

export interface ValidationSuccess<T> {
  readonly ok: true;
  readonly value: T;
}

export interface ValidationFailure {
  readonly ok: false;
  readonly errors: readonly string[];
}

export type ValidationResult<T> = ValidationSuccess<T> | ValidationFailure;

export const ORCHARD_TRIAGE_PRIORITY_BANDS = ['high', 'normal', 'low'] as const;
export type OrchardTriagePriorityBand =
  (typeof ORCHARD_TRIAGE_PRIORITY_BANDS)[number];

export interface OrchardTriageSummaryOutput {
  headline: string;
  moisture_guidance: string;
  triage_hint: string;
  calibration_notice: string;
  priority_band: OrchardTriagePriorityBand;
}

export const ORCHARD_TRIAGE_SUMMARY_BOUNDS = {
  headline: { min: 10, max: 80 },
  moisture_guidance: { min: 20, max: 200 },
  triage_hint: { min: 20, max: 220 },
  calibration_notice: { min: 15, max: 160 },
} as const satisfies Record<
  Exclude<keyof OrchardTriageSummaryOutput, 'priority_band'>,
  LengthBound
>;

export interface OrchardCareBriefOutput {
  stage_title: string;
  action_summary: string;
  weather_caution: string;
  safety_disclaimer: string;
}

export const ORCHARD_CARE_BRIEF_BOUNDS = {
  stage_title: { min: 8, max: 70 },
  action_summary: { min: 25, max: 240 },
  weather_caution: { min: 15, max: 180 },
  safety_disclaimer: { min: 20, max: 180 },
} as const satisfies Record<keyof OrchardCareBriefOutput, LengthBound>;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validateBoundedString(
  obj: Record<string, unknown>,
  key: string,
  bound: LengthBound,
  errors: string[]
): string | null {
  const raw = obj[key];
  if (typeof raw !== 'string') {
    errors.push(`Field "${key}" must be a string.`);
    return null;
  }
  const trimmed = raw.trim();
  if (trimmed.length < bound.min) {
    errors.push(
      `Field "${key}" length ${trimmed.length} is below minLength ${bound.min}.`
    );
    return null;
  }
  if (trimmed.length > bound.max) {
    errors.push(
      `Field "${key}" length ${trimmed.length} exceeds maxLength ${bound.max}.`
    );
    return null;
  }
  return trimmed;
}

function rejectExtraKeys(
  obj: Record<string, unknown>,
  allowedKeys: ReadonlySet<string>,
  errors: string[]
): void {
  for (const key of Object.keys(obj)) {
    if (!allowedKeys.has(key)) {
      errors.push(`Unexpected property "${key}" (additionalProperties: false).`);
    }
  }
}

export function validateOrchardTriageSummaryOutput(
  candidate: unknown
): ValidationResult<OrchardTriageSummaryOutput> {
  if (!isPlainObject(candidate)) {
    return { ok: false, errors: ['Output must be a plain JSON object.'] };
  }

  const allowed = new Set<string>([
    'headline',
    'moisture_guidance',
    'triage_hint',
    'calibration_notice',
    'priority_band',
  ]);
  const errors: string[] = [];
  rejectExtraKeys(candidate, allowed, errors);

  const headline = validateBoundedString(
    candidate,
    'headline',
    ORCHARD_TRIAGE_SUMMARY_BOUNDS.headline,
    errors
  );
  const moisture_guidance = validateBoundedString(
    candidate,
    'moisture_guidance',
    ORCHARD_TRIAGE_SUMMARY_BOUNDS.moisture_guidance,
    errors
  );
  const triage_hint = validateBoundedString(
    candidate,
    'triage_hint',
    ORCHARD_TRIAGE_SUMMARY_BOUNDS.triage_hint,
    errors
  );
  const calibration_notice = validateBoundedString(
    candidate,
    'calibration_notice',
    ORCHARD_TRIAGE_SUMMARY_BOUNDS.calibration_notice,
    errors
  );

  const rawPriority = candidate.priority_band;
  const isValidPriority =
    typeof rawPriority === 'string' &&
    (ORCHARD_TRIAGE_PRIORITY_BANDS as readonly string[]).includes(rawPriority);
  if (!isValidPriority) {
    errors.push(
      `Field "priority_band" must be one of: ${ORCHARD_TRIAGE_PRIORITY_BANDS.join(', ')}.`
    );
  }

  if (
    errors.length > 0 ||
    headline === null ||
    moisture_guidance === null ||
    triage_hint === null ||
    calibration_notice === null ||
    !isValidPriority
  ) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: {
      headline,
      moisture_guidance,
      triage_hint,
      calibration_notice,
      priority_band: rawPriority as OrchardTriagePriorityBand,
    },
  };
}

export function validateOrchardCareBriefOutput(
  candidate: unknown
): ValidationResult<OrchardCareBriefOutput> {
  if (!isPlainObject(candidate)) {
    return { ok: false, errors: ['Output must be a plain JSON object.'] };
  }

  const allowed = new Set<string>([
    'stage_title',
    'action_summary',
    'weather_caution',
    'safety_disclaimer',
  ]);
  const errors: string[] = [];
  rejectExtraKeys(candidate, allowed, errors);

  const stage_title = validateBoundedString(
    candidate,
    'stage_title',
    ORCHARD_CARE_BRIEF_BOUNDS.stage_title,
    errors
  );
  const action_summary = validateBoundedString(
    candidate,
    'action_summary',
    ORCHARD_CARE_BRIEF_BOUNDS.action_summary,
    errors
  );
  const weather_caution = validateBoundedString(
    candidate,
    'weather_caution',
    ORCHARD_CARE_BRIEF_BOUNDS.weather_caution,
    errors
  );
  const safety_disclaimer = validateBoundedString(
    candidate,
    'safety_disclaimer',
    ORCHARD_CARE_BRIEF_BOUNDS.safety_disclaimer,
    errors
  );

  if (
    errors.length > 0 ||
    stage_title === null ||
    action_summary === null ||
    weather_caution === null ||
    safety_disclaimer === null
  ) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: {
      stage_title,
      action_summary,
      weather_caution,
      safety_disclaimer,
    },
  };
}
