/**
 * Complete Agronomic Data Model for WalnutIQ: Tree Care & AI Count
 * Includes:
 * - Annual Phenology & Care Calendar
 * - Active Care Cycles & Live Countdowns (Watering, Feeding, Pruning/Chill)
 * - Regular Daily & Weekly Guidance Popups
 * - Tuya Smart Orchard Sensor Plugin Nodes (Moisture, Temp, Sun/UV, Weather/Humidity)
 * - Orchard Tree Registry & Grower Community Chat
 */

export type CareCategory = 'pruning' | 'watering' | 'feeding' | 'harvest' | 'winter';

export type CareVisualGuideType =
  | 'pruning'
  | 'winter_manure_kp'
  | 'fertilizer_npk'
  | 'irrigation_30_90'
  | 'winter_whitewash'
  | 'harvest_hullsplit';

export interface CareDummyGuide {
  title: string;
  whatPlainEnglish: string;
  whyItMatters: string;
  whenAndRepeatCycle: string;
  actAssess: string[];
  actCalculate: string[];
  actTakeAction: string[];
  mistakesToAvoid: string[];
  leafOrSoilTarget: string;
}

export interface CareTask {
  id: string;
  title: string;
  category: CareCategory;
  visualGuideType?: CareVisualGuideType;
  isAnnualRepeating?: boolean;
  lifecyclePhaseLabel?: string;
  repeatCycleDetail?: string;
  seasonYear: number;
  treeAgeYear: number;
  treeStageTitle: string;
  sortOrderDate: string;
  seasonLabel: string;
  monthRange: string;
  dueDateLabel: string;
  countdownLabel: string;
  cycleIntervalLabel: string;
  completed: boolean;
  pushNotificationEnabled: boolean;
  priority: 'high' | 'medium' | 'normal';
  description: string;
  dosageOrTip: string;
  dummyGuide?: Partial<CareDummyGuide>;
}

export interface TaskCountdownInfo {
  daysDiff: number;
  isOverdue: boolean;
  countdownLabel: string;
  shortCountdown: string;
}

export interface LiveCategoryCycleBanner {
  id: string;
  category: CareCategory;
  title: string;
  cycleName: string;
  countdownText: string;
  nextActionText: string;
  isOverdue: boolean;
  hasActiveTask: boolean;
}

export function getOrchardTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Computes exact day offset and overdue state from task.sortOrderDate vs todayIso.
 * Ensures header banners and cards never display stale hardcoded countdown numbers.
 */
export function computeTaskCountdownInfo(
  task: Pick<CareTask, 'sortOrderDate' | 'completed' | 'seasonYear' | 'treeAgeYear'>,
  todayIso: string = getOrchardTodayIso()
): TaskCountdownInfo {
  if (task.completed) {
    return {
      daysDiff: 0,
      isOverdue: false,
      countdownLabel: 'Completed • Done',
      shortCountdown: 'Completed',
    };
  }
  const todayMs = Date.parse(`${todayIso}T00:00:00Z`);
  const dueMs = Date.parse(`${task.sortOrderDate}T00:00:00Z`);
  const daysDiff = Math.round((dueMs - todayMs) / (1000 * 60 * 60 * 24));

  if (daysDiff < 0) {
    const overdueDays = Math.abs(daysDiff);
    return {
      daysDiff,
      isOverdue: true,
      countdownLabel: `OVERDUE by ${overdueDays} Day${overdueDays === 1 ? '' : 's'}`,
      shortCountdown: `Overdue ${overdueDays}d`,
    };
  }
  if (daysDiff === 0) {
    return {
      daysDiff: 0,
      isOverdue: true,
      countdownLabel: 'DUE TODAY • Action Required',
      shortCountdown: 'Due Today',
    };
  }
  if (daysDiff <= 7) {
    return {
      daysDiff,
      isOverdue: false,
      countdownLabel: `Due in ${daysDiff} Day${daysDiff === 1 ? '' : 's'}`,
      shortCountdown: `In ${daysDiff}d`,
    };
  }
  return {
    daysDiff,
    isOverdue: false,
    countdownLabel: `In ${daysDiff} Days`,
    shortCountdown: `In ${daysDiff}d`,
  };
}

/**
 * Dynamically builds the 4 top cycle summary banners from actual incomplete careTasks
 * so Winter, Feeding, Pruning, and Watering countdowns always match the Care Plan list.
 */
export function computeLiveCategoryCycleBanners(
  tasks: CareTask[],
  todayIso: string = getOrchardTodayIso()
): LiveCategoryCycleBanner[] {
  const categories: Array<{
    category: CareCategory;
    title: string;
    fallbackCycle: string;
  }> = [
    { category: 'winter', title: 'Winter Care', fallbackCycle: 'Whitewash & Chill' },
    { category: 'feeding', title: 'Feeding Cycle', fallbackCycle: 'K Winter + May–Aug N' },
    { category: 'pruning', title: 'Pruning Window', fallbackCycle: 'Late Feb – Mar Cuts' },
    { category: 'watering', title: 'Watering Cycle', fallbackCycle: 'May – Sept Drip' },
  ];

  return categories.map(({ category, title, fallbackCycle }) => {
    const incompleteForCategory = tasks
      .filter((t) => t.category === category && !t.completed)
      .sort((a, b) => a.sortOrderDate.localeCompare(b.sortOrderDate));
    const nextTask = incompleteForCategory[0];
    if (!nextTask) {
      return {
        id: `banner-${category}`,
        category,
        title,
        cycleName: fallbackCycle,
        countdownText: 'All Done',
        nextActionText: 'Cycle completed for this season',
        isOverdue: false,
        hasActiveTask: false,
      };
    }
    const info = computeTaskCountdownInfo(nextTask, todayIso);
    return {
      id: `banner-${category}`,
      category,
      title,
      cycleName: `${nextTask.monthRange} • ${nextTask.seasonLabel}`,
      countdownText: info.shortCountdown,
      nextActionText: nextTask.title,
      isOverdue: info.isOverdue,
      hasActiveTask: true,
    };
  });
}

export interface WeatherAdviceResult {
  status: 'go' | 'caution' | 'hold';
  badge: 'WEATHER GO' | 'ADJUST TIMING' | 'HOLD • WEATHER RISK';
  recommendation: string;
}

export const DEFAULT_DUMMY_GUIDES_BY_TYPE: Record<
  CareVisualGuideType,
  CareDummyGuide
> = {
  pruning: {
    title: 'Chandler Pruning Guide',
    whatPlainEnglish:
      'Pruning means trimming off a small number of poorly placed branches once a year while the walnut tree is asleep in late winter. For Chandler walnuts, we keep pruning very light ("Minimum / No-Heading pruning") — we mostly remove branches that block tractor/shaker access at the bottom or shade out inner leaves, rather than cutting every twig tip.',
    whyItMatters:
      'Sunlight makes walnut buds fruitful! When interior branches grow too crowded, inner spurs die in the dark and nuts only grow on the outside shell of the tree. Cleaning branches below 1.5 meters also lets you mow grass and attach a mechanical trunk shaker at harvest without tearing low bark. Warning: heavy cutting stunts young Chandler trees and slows down nut harvests by 1–2 years.',
    whenAndRepeatCycle:
      'ONCE A YEAR: Late February to early March ONLY, right before buds swell, on dry, sunny days above 4°C. Never prune in November/early winter (fresh cuts freeze-dieback) or in rain/fog (spreads fungal rot).',
    actAssess: [
      'Check the weather forecast: pick 2–3 dry, non-freezing days (>4°C).',
      'Walk completely around the tree before making one cut. Look up through the branches from underneath to spot crowded dark spots.',
      'Identify the tall center trunk (Central Leader) and make sure no side branch has grown thicker than 50% of the main trunk.',
    ],
    actCalculate: [
      'Year 0 (At Planting): Cut the bare-root whip back to 3–5 buds above the graft lump so one strong straight trunk grows.',
      'Years 1–3 (Training): Keep 4–6 main scaffold limbs spaced 20–30 cm apart vertically around the trunk (like a spiral staircase) with wide 45°–60° V-angles. Remove <15% total wood.',
      'Years 4–7+ (Bearing Trees): Remove ONLY 10–15% of total wood max! Keep lowest permanent branch starting at 1.5–1.8 m high above ground for machinery.',
    ],
    actTakeAction: [
      'Wipe your loppers/saw blades with 70% rubbing alcohol before moving to a new block so disease stays isolated.',
      'Always cut whole unwanted branches cleanly just outside the swollen bark ring ("Branch Collar Cut"). Never leave a long stick stub (it rots) and never shave flush into the trunk skin.',
      'Pull out crossed/rubbing limbs, vertical fast-growing "water-sprouts" inside the center, and branches hanging down into the 1.5 m shaker zone.',
    ],
    mistakesToAvoid: [
      'Do NOT trim the tips ("heading cuts") off outer branches once the tree starts bearing walnuts — Chandler produces most of its nuts on those side buds!',
      'Do NOT prune right before frost (<0°C) or rain.',
      'Do NOT remove more than 15–20% of a bearing tree in one winter (causes leafy jungle shoots and zero nuts).',
    ],
    leafOrSoilTarget:
      'Clear Trunk: 1.5–1.8 m | Scaffold Spacing: 20–30 cm apart | Angle: 45°–60° | Wood Removed: <10–15% in bearing trees.',
  },
  winter_manure_kp: {
    title: 'Winter Animal Manure, Potassium (K) & Phosphorus (P) Base Feeding Guide',
    whatPlainEnglish:
      'Winter base feeding is using low-cost, natural well-rotted animal manure (fully composted 6–12+ months cattle/cow, sheep/goat, or composted poultry manure) together with slow-moving Potassium Sulfate (K2SO4) and Phosphorus (P2O5) while walnut trees are asleep between harvest and early spring.',
    whyItMatters:
      'Unlike Nitrogen, Potassium and Phosphorus barely move down through soil — applying them in post-harvest Nov/Dec or mid-winter Jan to mid-Feb lets gentle winter rains slowly carry them down to 30–90 cm walnut roots right when spring growth starts! Aged organic manure builds crumbly soil humus that holds summer water in sandy orchards, drains heavy clay, feeds soil microbes, and slowly releases ~20–30% of spring Nitrogen once soil warms above 10–12°C — while leaving >120 days before autumn harvest so ground-picked nuts stay completely clean and food-safe. By contrast, raw/fresh manure or fast synthetic Nitrogen (Urea/Nitrate) applied in winter burns roots or gets washed underground before sleeping roots can drink it.',
    whenAndRepeatCycle:
      'WINTER BASE FEED WINDOW (POST-HARVEST NOV/DEC -> MID-WINTER JAN -> FINAL CUTOFF MID-FEB BEFORE SPRING): Apply well-rotted manure + Potassium (K) & Phosphorus (P) after leaf drop in Nov/Dec, OR finish incorporation in mid-winter (Jan to mid-Feb) before spring budswell (>120 days before harvest). NEVER apply synthetic fast-release Nitrogen (Urea/Nitrate) in winter — wait until May.',
    actAssess: [
      'Check manure age & cure FIRST: it must be aged/composted 6–12+ months, dark brown/black, crumbly, cool to touch, and smell like damp forest soil — NEVER spread hot, sticky, fresh manure smelling of strong ammonia.',
      'Check winter weather: spread on calm days BEFORE gentle winter rain (10–35 mm) carries Potassium & Phosphorus downward — AVOID steep mud or >45 mm torrential runoff storms that wash manure into ditches.',
      'Match manure strength to animal source: composted poultry manure is ~3x stronger/saltier than cow/steer or sheep manure, so use a much smaller weight of poultry litter.',
    ],
    actCalculate: [
      'Year 1 (Saplings): ZERO manure or fertilizer in the planting hole! Surface-ring 5–8 kg/tree of cool aged cow/sheep manure starting 45–60 cm out from the thin stem.',
      'Years 2–3 (Non-Bearing): 10–20 kg/tree aged cow/sheep manure (OR 3–5 kg/tree composted poultry manure) + 200–250 g Potassium Sulfate (K2SO4) + 150 g Phosphorus (P2O5) around expanding drip line.',
      'Years 4–5 (Early Bearing): 25–35 kg/tree aged cow/sheep manure (OR 7–10 kg/tree composted poultry) + 400–500 g K2SO4 + 250 g P2O5 if soil P <15 ppm.',
      'Years 6–7+ (Mature Bearing): 40–60 kg/tree well-rotted cow/sheep manure (20–30 tons/ha) OR 10–15 kg/tree aged poultry manure (5–7 tons/ha) + 0.7–1.4 kg K2SO4/tree (150–300 kg K2O/ha) + 0.4–0.8 kg P2O5/tree if winter soil test shows P <15 ppm. CREDIT RULE: Deduct ~20–30% off your May–August spring Nitrogen budget when manure is applied!',
    ],
    actTakeAction: [
      'KEEP-OUT COLLAR RING (45–60 cm): Never pile wet manure or granular fertilizer touching the walnut trunk bark! Wet decomposing manure against trunk neck invites fatal Phytophthora collar rot.',
      'Band manure, Potassium, and Phosphorus evenly in a wide 45–200 cm ring under the branch drip edge where winter feeding roots sit.',
      'Lightly disk or rake manure 5–8 cm into the top soil within 24–48 hours (if vineyard/orchard floor allows) before gentle rain so ammonia does not evaporate into the air.',
    ],
    mistakesToAvoid: [
      'NEVER spread fresh/raw, uncomposted manure — high ammonia and salts burn winter roots and violate >120-day ground-harvest food safety.',
      'NEVER pile manure against the tree trunk collar — leave at least 45–60 cm bare space around the base.',
      'NEVER apply fast-release Urea or Ammonium Nitrate in Nov–Feb (dormant trees cannot absorb winter Nitrogen).',
      'NEVER apply manure closer than 120 days before autumn shaking onto soil.',
    ],
    leafOrSoilTarget:
      'Manure Age: Composted 6–12+ mo | Keep Clear: 45–60 cm around trunk | Target Spring Credits: ~20–30% N + Soil P >15 ppm & July Leaf K >=1.2%.',
  },
  fertilizer_npk: {
    title: 'Chandler Feeding & Soil Nutrition Guide',
    whatPlainEnglish:
      'Feeding supplies the 4 essential walnut building blocks: Nitrogen (N) builds green leaves and nut kernels, Potassium (K) swells nut size and shell weight, Zinc (Zn) keeps leaves full-sized so they don’t stunt ("little-leaf"), and Boron (B) helps walnut flowers pollinate and set nuts.',
    whyItMatters:
      'Walnuts hungry for Nitrogen or Potassium drop small, lightweight, poorly filled kernels — every ton of harvested walnuts permanently removes ~14 kg of Nitrogen and large amounts of Potassium from your field. Putting all Nitrogen down in winter or April wastes money because dormant roots are asleep and spring rains wash it past the roots! Note: if you already spread well-rotted animal manure in Dec–Feb, credit ~20–30% toward your May–Aug Nitrogen.',
    whenAndRepeatCycle:
      'WINTER BASE (DEC–MID-FEB): Well-rotted animal manure + Potassium (K) & Phosphorus (P) ONLY. ZINC + BORON: April foliar spray on new 5–10 cm shoots. NITROGEN CYCLE: Start May (25%) -> Repeat June (25%) -> July (25%) -> FINAL STOP Mid-August (25%). NEVER apply fast Nitrogen in winter or after mid-August.',
    actAssess: [
      'Check moisture & rain first: never spread dry fertilizer before heavy storm rain (>40 mm) that washes nutrients away.',
      'Check if winter manure was applied: subtract 20–30% from synthetic May–August Nitrogen so trees do not over-grow watery shoots.',
      'Look at spring leaves: tiny crinkled yellow-striped leaves mean Zinc deficit; burnt dry brown leaf edges in summer suggest too much Boron or salt. Pick 100 middle leaflets every July for lab testing.',
    ],
    actCalculate: [
      'Year 1 (Just Planted): ZERO fertilizer in the planting hole! Wait until shoots grow 15–20 cm, then feed ~100 g actual N/tree split across May–July (e.g., ~75 g Urea per month per tree).',
      'Years 2–3 (Non-Bearing): 250–350 g actual N/tree/year (split 3x May–Jul) + Dec/Feb base manure & K2SO4.',
      'Years 4–5 (Early Bearing): 450–650 g actual N/tree/year + Winter K2SO4 + Spring Foliar 3 kg Zinc Sulfate/ha.',
      'Years 6–7+ (Mature Bearing): UC Davis rule = ~14–18 kg actual N per ton of expected walnuts (~100–160 kg N/ha/year = ~250–350 g actual N/tree in EACH of the 4 monthly splits May/Jun/Jul/Aug, reduced 20–30% if winter manure applied) + 150–300 kg K2O/ha + 3–5 kg/ha Zinc + 1 kg/ha Boron (ONLY if deficient).',
    ],
    actTakeAction: [
      'KEEP-OUT ZONE: Never drop fertilizer within 0–30 cm of the tree trunk bark — it chemically burns the collar!',
      'Spread or drip-fertigate evenly around the Active Root Ring (30–180 cm out under the branch drip edge).',
      'When drip-fertigating, run clean water first, inject fertilizer during the FINAL THIRD of the irrigation cycle, then flush 15 mins so food rests right in the 30–90 cm feeder roots.',
    ],
    mistakesToAvoid: [
      'Do NOT put fertilizer against the trunk or inside the planting hole of baby trees.',
      'Do NOT feed Nitrogen in September or October — soft new autumn shoots get killed by winter frost.',
      'Do NOT spray Boron blindly without testing irrigation water: walnut trees burn easily above 300 ppm leaf Boron.',
    ],
    leafOrSoilTarget:
      'July Leaf Targets (UC Davis): N 2.2–3.2% | K >1.2% | Zn >=20 ppm | B 36–200 ppm (Toxic >300 ppm) | Final N Cutoff: Mid-August.',
  },
  irrigation_30_90: {
    title: '30 cm / 90 cm Dual-Depth Watering Guide',
    whatPlainEnglish:
      'Walnut trees drink from two underground zones: the top 30 cm layer holds feeder roots right under your drip lines, while down to 90 cm is your orchard’s deep "reserve tank." Good watering means letting the winter rain drain slightly in spring, then soaking deeply into both 30 cm and 90 cm layers throughout summer until September harvest.',
    whyItMatters:
      'In June, your walnut shells lock their final size — low water in June means permanently tiny nuts! In July and August, nuts pack fat and weight into the kernel inside — drought heat in July/August causes dark, shriveled kernels that buyers reject. However, too much water right against the trunk collar in spring causes fatal root rot (Phytophthora), and heavy water in late September glues green hulls onto the shells!',
    whenAndRepeatCycle:
      'REPEAT CYCLE (MAY -> STOP SEPT): May = Start only when 30cm probe drops <65% (Normal: 1x every 14d, 6–8h drip). June = Shell Sizing (Normal: every 10d for 8–10h; Hot >32°C: every 7d). July & August = PEAK DEMAND (Normal weather: at least 2x every 14d for 8–10h; Hot weather >35°C: at least 3x every 10d for 10h drip). September = 1 final light 4–6h soak early Sept, then STOP WATER 7–10 days before harvest!',
    actAssess: [
      'Check your 30 cm Soil Moisture sensor first: if >75% (from winter/spring rain), KEEP PUMPS OFF! Walnuts need root oxygen.',
      'Check your 90 cm storage zone (with soil auger or deep probe): squeeze soil 60–90 cm down — if it crumbles like dry powder instead of forming a loose ball, it needs a longer drip run.',
      'Look at the trunk base: verify zero puddles or wet mud sit within 30 cm of the bark.',
    ],
    actCalculate: [
      'Formula: Drip Hours = Needed Liters per Tree ÷ Total Emitter Flow (L/hr per tree). Example: if a mature tree needs 400 L and has five 8 L/hr drippers (= 40 L/hr), run drip for 10 hours!',
      'Young Trees (Years 1–3): May/Jun = 25–40 L/tree every 4–5 days; Peak Jul/Aug = 50–80 L/tree every 3–4 days. Taper Sept.',
      'Mature Trees (Years 6–7+): May = ~150–220 L/tree every 10–14d; Jun = ~300–400 L/tree every 7–10d (8–10h drip); Jul/Aug Peak = ~190–230 L/tree/DAY (~500–700 L per 10h cycle: 2x/14d in mild weather, 3x/10d in >35°C heat!).',
    ],
    actTakeAction: [
      'Keep drip lines & micro-sprinklers at least 30–50 cm OUT from the trunk bark so the neck ("collar") stays dry.',
      'Run deeper, less frequent cycles rather than tiny daily sprinkles so water reaches down to 90 cm (sandy soils water every 5–7d, loam every 7–10d, clay every 10–14d).',
      'Stop irrigation cleanly 7–10 days before shaking in late September once ~80% of hulls split.',
    ],
    mistakesToAvoid: [
      'Do NOT turn on fixed weekly timers in wet April/May before soil drains below 70% (suffocates roots).',
      'Do NOT let sprinklers hit the trunk wood directly.',
      'Do NOT overwater in late September during hull split (causes dark pellicle, stuck green hulls, and kernel mold).',
    ],
    leafOrSoilTarget:
      '30 cm Zone Target: 60%–75% | 90 cm Tank Target: >50% | Repeat Window: May Start -> Jul/Aug Peak (2x/14d mild or 3x/10d hot, ~10h drip) -> Sept Cutoff.',
  },
  winter_whitewash: {
    title: 'Winter Trunk Paint, Cleanup & Chill Audit',
    whatPlainEnglish:
      'Before harsh winter weather arrives, growers clean dead black hulls off the ground and paint the sunny southwest side of young trunks with diluted white water-based house paint. In January, we also check "Chill Hours" (total cold hours between 0°C and 7.2°C) so trees wake up together in spring.',
    whyItMatters:
      'In winter, bright afternoon sun heats up dark brown walnut bark to +20°C — then at night, freezing air drops bark below -3°C. That sudden heat-then-freeze bursts living bark open ("Winter Sunscald"), inviting fatal wood borers and cankers! White latex paint bounces sun rays away to keep bark cool, and removing black autumn hulls eliminates next year’s Walnut Blight germs.',
    whenAndRepeatCycle:
      'ANNUAL WINTER CYCLE: Nov = Hull cleanup + 50/50 Whitewash on a dry day (<70% RH, >5°C). Jan = Chill hour check (Chandler needs 700–1,000 hrs) + Dormant oil spray if scale insects are present.',
    actAssess: [
      'Check humidity & rain: paint ONLY when bark is dry (<70% RH) with 24 hours of dry weather above 5°C ahead so paint dries permanently.',
      'Inspect the base of trunks for wet piles of black rotting walnut hulls and leaves.',
    ],
    actCalculate: [
      'Mix Formula: 1 part White Interior Flat WATER-BASED Latex Paint + 1 part clean water (50/50 mix). Use roughly 0.25 L mixed paint per young tree.',
      'Target Paint Height: soil line up to the lowest main scaffold fork (South & Southwest sides thickest).',
      'Jan Dormant Spray (only if needed): 1.5% horticultural dormant oil when temperatures hold above 4°C for 24h.',
    ],
    actTakeAction: [
      'Rake all fallen blackened leaves and dark hulls at least 50 cm away from every tree trunk and shred or bury them.',
      'Brush the 50/50 white latex mix smoothly from ground collar up to first main branches — never use glossy oil paint!',
      'Check Chill Hours in the Sensor page in January to confirm your Chandler block is approaching 700–1,000 cold hours.',
    ],
    mistakesToAvoid: [
      'NEVER use oil-based, enamel, or exterior glossy paints — chemical solvents burn and suffocate bark!',
      'Do NOT paint wet, muddy, or freezing trunks.',
    ],
    leafOrSoilTarget:
      'Mix: 50% Flat White Water-Based Latex / 50% Water | Dry Air: <70% RH | Chandler Chill Hours Goal: 700–1,000 hrs (0°C–7.2°C).',
  },
  harvest_hullsplit: {
    title: 'Harvest Maturity, Shaking & Safe Drying Guide',
    whatPlainEnglish:
      'Chandler walnuts are ripe inside BEFORE the green outer husk cracks open! When 80% of green hulls split cleanly away from the tan walnut shell in late September/October, you shake the crop down, strip off green hulls, wash clean, and warm-air dry until kernels snap crisp.',
    whyItMatters:
      'Green walnut hulls turn black quickly after falling and drip dark staining tannin juice straight through the shell onto the nut kernel inside. Waiting even 2–3 days after harvest before de-hulling or drying too hot (>43°C) ruins valuable "Extra Light" kernels into dark, bitter "Amber" grades worth half the market price.',
    whenAndRepeatCycle:
      'ANNUAL HARVEST (LATE SEPT – OCT): Cut off water 7–10 days prior, harvest as soon as 80% of hulls separate cleanly from shells, process & wash within 24 hours.',
    actAssess: [
      'Walk random trees across the 4 quadrants (NW, NE, SW, SE): twist green hulls on 20 sample nuts — when 80% slip off cleanly, harvest immediately!',
      'Run Camera AI Canopy Count just before shaking, then Ground Finder mode right after raking/picking so hidden nuts under leaves aren’t left to rot.',
    ],
    actCalculate: [
      'Age Check: Years 1–3 = 0 nuts (do not expect crop). Year 4 = ~0.5–0.8 kg/tree (HAND PICK ONLY!). Years 5–7+ = ~2.1 kg -> 3.8 kg -> 5.3+ kg/tree.',
      'Hull & Wash SLA: Strictly within 24 hours of shaking.',
      'Safe Dryer Limit: Air temperature STRICTLY BELOW 43°C (110°F) until kernel moisture hits 8.0%.',
    ],
    actTakeAction: [
      'Shake mature trunks gently for 3–5 seconds (never shake thin-barked Year 4 trees).',
      'Pick up fallen nuts off orchard soil immediately, strip hulls, wash clean, and spread in airy shade or forced-air dryers (<43°C).',
      'Test dryness by snapping a kernel: a properly dried 8% walnut snaps cleanly rather than bending rubbery.',
    ],
    mistakesToAvoid: [
      'NEVER dry walnuts above 43°C (110°F) — high heat cooks natural nut oils rancid and splits shells.',
      'NEVER leave harvested walnuts sitting in wet piles or black hulls overnight.',
      'NEVER attach a mechanical shaker to trees younger than 5 years or <10 cm trunk thickness.',
    ],
    leafOrSoilTarget:
      'Hull Split Trigger: 80% | Processing Limit: <24h | Max Dryer Temp: <43°C (110°F) | Final Kernel Moisture: 8.0%.',
  },
};

export function inferVisualGuideType(task: CareTask): CareVisualGuideType {
  if (task.visualGuideType) return task.visualGuideType;
  if (task.category === 'pruning') return 'pruning';
  if (task.category === 'watering') return 'irrigation_30_90';
  if (task.category === 'harvest') return 'harvest_hullsplit';
  if (task.category === 'feeding') return 'fertilizer_npk';
  return 'winter_whitewash';
}

export function resolveCareTaskDummyGuide(task: CareTask): CareDummyGuide {
  const guideType = inferVisualGuideType(task);
  const base = DEFAULT_DUMMY_GUIDES_BY_TYPE[guideType];
  return {
    title: task.dummyGuide?.title ?? base.title,
    whatPlainEnglish: task.dummyGuide?.whatPlainEnglish ?? base.whatPlainEnglish,
    whyItMatters: task.dummyGuide?.whyItMatters ?? base.whyItMatters,
    whenAndRepeatCycle:
      task.dummyGuide?.whenAndRepeatCycle ?? base.whenAndRepeatCycle,
    actAssess: task.dummyGuide?.actAssess ?? base.actAssess,
    actCalculate: task.dummyGuide?.actCalculate ?? base.actCalculate,
    actTakeAction: task.dummyGuide?.actTakeAction ?? base.actTakeAction,
    mistakesToAvoid: task.dummyGuide?.mistakesToAvoid ?? base.mistakesToAvoid,
    leafOrSoilTarget: task.dummyGuide?.leafOrSoilTarget ?? base.leafOrSoilTarget,
  };
}

export interface AgeAdaptedTaskGuidance {
  ageStageBadge: string;
  isDifferentInEarlyYears: boolean;
  ageSpecificInstruction: string;
  recommendedDosageForAge: string;
}

/**
 * Highlights how a step in the 12-month repeating Chandler plan differs
 * depending on the grower's selected tree/block age (Year 1 sapling vs Year 2–3 vs Year 4 vs Year 5–7+).
 */
export function getAgeAdaptedTaskGuidance(
  task: CareTask,
  treeAgeYears: number
): AgeAdaptedTaskGuidance {
  const safeAge = Math.max(1, treeAgeYears);
  const guideType = inferVisualGuideType(task);

  if (safeAge === 1) {
    if (guideType === 'pruning') {
      return {
        ageStageBadge: 'YEAR 1 DIFFERENCE • HEADING TO 3–5 BUDS',
        isDifferentInEarlyYears: true,
        ageSpecificInstruction:
          'Unlike older trees, cut newly planted Year 1 whips cleanly to 3–5 buds above graft union and select ONE tallest central leader stem.',
        recommendedDosageForAge: 'Zero lateral nut wood yet; focus 100% on straight trunk & central leader.',
      };
    }
    if (guideType === 'winter_manure_kp') {
      return {
        ageStageBadge: 'YEAR 1 DIFFERENCE • SURFACE MULCH ONLY',
        isDifferentInEarlyYears: true,
        ageSpecificInstruction:
          'CRITICAL FOR SAPLINGS: Never put animal manure inside the planting hole or against tender green bark! Place a thin ring of fully aged composted cow/sheep manure 45–60 cm away from the trunk.',
        recommendedDosageForAge: '5–8 kg/tree aged cow/sheep manure ONLY (avoid raw poultry manure on Year 1 saplings).',
      };
    }
    if (guideType === 'fertilizer_npk') {
      return {
        ageStageBadge: 'YEAR 1 DIFFERENCE • ZERO IN PLANTING HOLE',
        isDifferentInEarlyYears: true,
        ageSpecificInstruction:
          'CRITICAL FOR SAPLINGS: Put ZERO fertilizer in the planting hole or against young bark! Feed lightly only after shoots reach 15–20 cm.',
        recommendedDosageForAge: '~100 g actual N/tree total split May–July (~35 g/month) • Keep 30 cm clear around stem.',
      };
    }
    if (guideType === 'irrigation_30_90') {
      return {
        ageStageBadge: 'YEAR 1 DIFFERENCE • SMALL ROOTBALL WATER',
        isDifferentInEarlyYears: true,
        ageSpecificInstruction:
          'Year 1 roots sit in top 30–40 cm! Water gently more often without ponding clay around the tender collar.',
        recommendedDosageForAge: '25–45 L/tree twice weekly (0.4–0.6 m ring) • Keep trunk neck bone-dry.',
      };
    }
    if (guideType === 'harvest_hullsplit') {
      return {
        ageStageBadge: 'YEAR 1 • NON-BEARING (0 NUTS)',
        isDifferentInEarlyYears: true,
        ageSpecificInstruction:
          'Walnut trees produce ZERO nuts in Years 1–3. Pinch off any stray flowers so all root energy builds the trunk.',
        recommendedDosageForAge: 'Expected Harvest: 0 kg • Focus 100% on root & leader growth.',
      };
    }
    return {
      ageStageBadge: 'YEAR 1 • FULL SUNSCALD WHITEWASH PRIORITY',
      isDifferentInEarlyYears: true,
      ageSpecificInstruction:
        'Young thin bark cracks easily in winter sun! Paint entire trunk from soil line to top buds with 50/50 white water-based latex.',
      recommendedDosageForAge: '50% flat white interior latex + 50% water (~0.15 L/sapling).',
    };
  }

  if (safeAge <= 3) {
    if (guideType === 'pruning') {
      return {
        ageStageBadge: `YEAR ${safeAge} DIFFERENCE • SCAFFOLD SELECTION`,
        isDifferentInEarlyYears: true,
        ageSpecificInstruction:
          'Pick 4–6 spiral primary scaffolds spaced 20–30 cm vertically (>45° angle). Use thinning cuts (No-Heading) to bring early Year 5 yield faster.',
        recommendedDosageForAge: 'Cut <15% canopy; keep side branches <50% trunk thickness.',
      };
    }
    if (guideType === 'winter_manure_kp') {
      return {
        ageStageBadge: `YEAR ${safeAge} DIFFERENCE • LIGHT MANURE + K-P BASE`,
        isDifferentInEarlyYears: true,
        ageSpecificInstruction:
          'Spread well-rotted manure + base Potassium & Phosphorus across the widening canopy drip ring (keep 45 cm trunk collar bare) so spring roots expand cleanly.',
        recommendedDosageForAge: '10–20 kg/tree cow/sheep manure (or 3–5 kg poultry) + 200–250 g K2SO4 + 150 g P2O5.',
      };
    }
    if (guideType === 'fertilizer_npk') {
      return {
        ageStageBadge: `YEAR ${safeAge} DIFFERENCE • REDUCED YOUNG RATE`,
        isDifferentInEarlyYears: true,
        ageSpecificInstruction:
          'Apply ~25–35% of mature rate around the expanding drip line so young trees build roots without salty over-fertilizing.',
        recommendedDosageForAge: '200–350 g actual N/tree/year split May–Jul + 250 g K2SO4 in Dec.',
      };
    }
    if (guideType === 'irrigation_30_90') {
      return {
        ageStageBadge: `YEAR ${safeAge} DIFFERENCE • TRAINING DEEP ROOTS`,
        isDifferentInEarlyYears: true,
        ageSpecificInstruction:
          'Push emitters 50–80 cm outward as canopy grows so roots chase water toward the 60 cm zone.',
        recommendedDosageForAge: '60–120 L/tree per soak (every 4–6d hot / 7–10d mild).',
      };
    }
    if (guideType === 'harvest_hullsplit') {
      return {
        ageStageBadge: `YEAR ${safeAge} DIFFERENCE • NON-BEARING (STRIP FLOWERS)`,
        isDifferentInEarlyYears: true,
        ageSpecificInstruction:
          'Still non-bearing until Years 4–5! Strip occasional premature Year 2–3 nutlets to double frame size.',
        recommendedDosageForAge: 'Expected Harvest: 0 kg commercial nuts until Year 4–5.',
      };
    }
    return {
      ageStageBadge: `YEAR ${safeAge} • MAINTAIN TRUNK WHITEWASH`,
      isDifferentInEarlyYears: true,
      ageSpecificInstruction:
        'Re-coat exposed young scaffold forks & Southwest bark with 50/50 white latex before winter frost.',
      recommendedDosageForAge: '~0.2 L/tree of 50/50 white latex + water.',
    };
  }

  if (safeAge === 4) {
    if (guideType === 'harvest_hullsplit') {
      return {
        ageStageBadge: 'YEAR 4 DIFFERENCE • HAND PICK ONLY (NO SHAKER)',
        isDifferentInEarlyYears: true,
        ageSpecificInstruction:
          'Trees enter first light bearing (~45–65 nuts/tree)! NEVER use a mechanical trunk shaker on Year 4 bark — pick nuts by hand.',
        recommendedDosageForAge: 'Expected: ~0.5–0.8 kg/tree • Hand-pick & <43°C dry.',
      };
    }
    if (guideType === 'winter_manure_kp') {
      return {
        ageStageBadge: 'YEAR 4 DIFFERENCE • EARLY CROP MANURE + K BUILD',
        isDifferentInEarlyYears: true,
        ageSpecificInstruction:
          'Winter composted manure + Potassium prepares first light nut bearing while feeding beneficial root fungi before budbreak.',
        recommendedDosageForAge: '25–35 kg/tree cow/sheep manure (or 7–10 kg poultry) + 400–500 g K2SO4 (45–60 cm clear of bark).',
      };
    }
    if (guideType === 'fertilizer_npk') {
      return {
        ageStageBadge: 'YEAR 4 DIFFERENCE • EARLY BEARING RATE',
        isDifferentInEarlyYears: true,
        ageSpecificInstruction:
          'Scale to ~50–60% of mature Chandler N & K rates across the 4 May–August splits to support the very first nut crop.',
        recommendedDosageForAge: '450–650 g actual N/tree/yr (4 splits) + 500 g K2SO4 + 3 kg ZnSO4/ha.',
      };
    }
    return {
      ageStageBadge: 'YEAR 4 • TRANSITION TO BEARING',
      isDifferentInEarlyYears: true,
      ageSpecificInstruction:
        'Transition from heavy structural training to light canopy thinning (<15%) and steady May–Sept irrigation (~150–250 L/tree/wk).',
      recommendedDosageForAge: 'Ramp irrigation & Potassium ahead of first commercial Year 5 crop.',
    };
  }

  return {
    ageStageBadge: `YEAR ${safeAge} • COMMERCIAL BEARING SCHEDULE`,
    isDifferentInEarlyYears: false,
    ageSpecificInstruction:
      'Follow full commercial Chandler schedule: Dec–Feb aged manure + K/P base, May–Aug 4-split fertigation, May–Sept 30cm/90cm deep irrigation + <10–15% light pruning.',
    recommendedDosageForAge: task.dosageOrTip,
  };
}

export interface DynamicSeasonHistoryGroup {
  seasonYear: number;
  treeAgeYear: number;
  stageTitle: string;
  tasks: CareTask[];
}

/**
 * Generates grower-specific orchard history dynamically from their `plantedYear` up to `currentYear - 1`.
 * Example: planted 2024 in 2026 -> 2-year history (2025, 2024); planted 2019 in 2026 -> 7-year history (2025..2019).
 */
export function buildDynamicOrchardHistoryForPlantedYear(
  plantedYear: number,
  currentYear: number = 2026
): DynamicSeasonHistoryGroup[] {
  const safePlanted = Math.min(currentYear - 1, Math.max(1985, plantedYear));
  const groups: DynamicSeasonHistoryGroup[] = [];

  for (let year = currentYear - 1; year >= safePlanted; year--) {
    const ageInYear = year - safePlanted + 1;
    const isNonBearing = ageInYear <= 3;

    let stageTitle = `Year ${ageInYear} (${year}) • Commercial Harvest History`;
    if (ageInYear === 1) {
      stageTitle = `Year 1 (${year}) • Planting & Root Establishment (0 Nuts)`;
    } else if (ageInYear === 2) {
      stageTitle = `Year 2 (${year}) • Non-Bearing Primary Scaffolds (0 Nuts)`;
    } else if (ageInYear === 3) {
      stageTitle = `Year 3 (${year}) • Non-Bearing Canopy Framework (0 Nuts)`;
    } else if (ageInYear === 4) {
      stageTitle = `Year 4 (${year}) • First Light Hand-Picked Crop (~0.6 kg/tree)`;
    } else if (ageInYear === 5) {
      stageTitle = `Year 5 (${year}) • First Commercial Harvest (~2.1 kg/tree)`;
    } else if (ageInYear === 6) {
      stageTitle = `Year 6 (${year}) • Ramping Commercial Yield (~3.8 kg/tree)`;
    }

    const tasks: CareTask[] = isNonBearing
      ? [
          {
            id: `hist-${safePlanted}-${year}-care`,
            title:
              ageInYear === 1
                ? `Year 1 (${year}): Bare-Root Planting, 3–5 Bud Heading & Whitewash (0 Nuts)`
                : ageInYear === 2
                  ? `Year 2 (${year}): 4–6 Spiral Primary Scaffolds & Flower Stripping (0 Nuts)`
                  : `Year 3 (${year}): Secondary Scaffolds (>45° Angle) & Canopy Frame (0 Nuts)`,
            category: ageInYear === 1 ? 'winter' : 'pruning',
            visualGuideType: ageInYear === 1 ? 'winter_whitewash' : 'pruning',
            seasonYear: year,
            treeAgeYear: ageInYear,
            treeStageTitle: stageTitle,
            sortOrderDate: `${year}-03-15`,
            seasonLabel: `Non-Bearing Year ${ageInYear}`,
            monthRange: `${year}`,
            dueDateLabel: `${year} Season Record`,
            countdownLabel: 'Completed • Archived',
            cycleIntervalLabel: '0 kg Harvest (Non-Bearing)',
            completed: true,
            pushNotificationEnabled: false,
            priority: 'high',
            description:
              ageInYear === 1
                ? 'Planted bare-root trees, staked central leader, kept ZERO fertilizer in planting hole, and painted trunks 50/50 white latex.'
                : 'Built wide 45°–60° scaffolds 20–30 cm apart vertically. Stripped premature flowers so energy went 100% into roots and trunk caliper (walnuts bear from Year 4–5).',
            dosageOrTip:
              ageInYear === 1
                ? '25–45 L/tree gentle rootball watering • First ~100g N/tree split only after 15 cm shoots.'
                : '200–350 g N/tree split May–Jul • Zero shaker on young bark.',
          },
        ]
      : [
          {
            id: `hist-${safePlanted}-${year}-harvest`,
            title:
              ageInYear === 4
                ? `Year 4 (${year}) Transition: Hand-Picked First Nutlets (~0.6 kg/tree)`
                : `Year ${ageInYear} (${year}) Harvest & <43°C Drying Audit (~${(ageInYear === 5 ? 2.1 : Math.min(8.2, 2.1 + (ageInYear - 5) * 1.6)).toFixed(1)} kg/tree)`,
            category: 'harvest',
            visualGuideType: 'harvest_hullsplit',
            seasonYear: year,
            treeAgeYear: ageInYear,
            treeStageTitle: stageTitle,
            sortOrderDate: `${year}-10-08`,
            seasonLabel: 'Autumn Harvest Record',
            monthRange: `Oct ${year}`,
            dueDateLabel: `Oct ${year}`,
            countdownLabel: 'Completed • Archived',
            cycleIntervalLabel: 'Harvest & Drying Audit',
            completed: true,
            pushNotificationEnabled: false,
            priority: 'high',
            description:
              ageInYear === 4
                ? 'Very first transition crop (~45–65 nuts/tree). Hand-picked without attaching mechanical shakers to thin 4-year bark.'
                : `Harvested at 80% hull split, de-hulled within 24h, and dried below 43°C down to 8.0% kernel moisture.`,
            dosageOrTip: 'Logged in field block baseline for upcoming season calibration.',
          },
          {
            id: `hist-${safePlanted}-${year}-summer`,
            title: `Year ${ageInYear} (${year}) May–Aug 4-Split N/K & May–Sept Drip Log`,
            category: 'watering',
            visualGuideType: 'irrigation_30_90',
            seasonYear: year,
            treeAgeYear: ageInYear,
            treeStageTitle: stageTitle,
            sortOrderDate: `${year}-07-15`,
            seasonLabel: 'Summer Water & Feed',
            monthRange: `May–Sep ${year}`,
            dueDateLabel: `Jul ${year}`,
            countdownLabel: 'Completed • Archived',
            cycleIntervalLabel: '30cm / 90cm Drip Log',
            completed: true,
            pushNotificationEnabled: false,
            priority: 'medium',
            description:
              'Tracked 30 cm feeder probe (60–75%) and 90 cm storage zone (>50%) alongside 4-split May–Aug fertigation and July leaf sampling.',
            dosageOrTip: 'Water tapered early September at 80% hull split for clean harvest.',
          },
        ];

    groups.push({
      seasonYear: year,
      treeAgeYear: ageInYear,
      stageTitle,
      tasks,
    });
  }

  return groups;
}

export function getWeatherAdaptiveTaskAdvice(
  task: CareTask,
  weather: {
    airTempC: number;
    soilMoisturePct: number;
    relativeHumidityPct: number;
    frostDays14d: number;
    minTemp14dC: number;
    maxTemp14dC: number;
    totalRain14dMm: number;
    rainDays14d: number;
    maxUv14d: number;
  } | null,
  soilType: 'loam' | 'clay' | 'sandy' = 'loam'
): WeatherAdviceResult {
  const guideType = inferVisualGuideType(task);
  if (!weather) {
    return {
      status: 'caution',
      badge: 'ADJUST TIMING',
      recommendation: `Refresh live location weather to tailor this ${task.category} step (${soilType.toUpperCase()} soil baseline active).`,
    };
  }

  if (guideType === 'pruning') {
    if (weather.minTemp14dC <= 0 || weather.frostDays14d > 0) {
      return {
        status: 'hold',
        badge: 'HOLD • WEATHER RISK',
        recommendation: `Freeze ahead (min ${weather.minTemp14dC}°C in next 14d): delay pruning until dry >4°C days so fresh cuts do not freeze-kill shoots.`,
      };
    }
    if (weather.rainDays14d >= 4 || weather.relativeHumidityPct >= 78) {
      return {
        status: 'caution',
        badge: 'ADJUST TIMING',
        recommendation: `Damp period (${weather.rainDays14d} wet days / ${weather.relativeHumidityPct}% RH): prune ONLY on dry breeze mornings to block fungal canker spores.`,
      };
    }
    return {
      status: 'go',
      badge: 'WEATHER GO',
      recommendation: `Dry calm weather (${weather.airTempC}°C • ${weather.relativeHumidityPct}% RH): safe window for clean collar pruning cuts.`,
    };
  }

  if (guideType === 'winter_whitewash') {
    if (weather.relativeHumidityPct >= 75 || weather.rainDays14d >= 5) {
      return {
        status: 'hold',
        badge: 'HOLD • WEATHER RISK',
        recommendation: `Humidity ${weather.relativeHumidityPct}% RH & wet forecast (${weather.totalRain14dMm} mm): wait for 24h dry >5°C window so 50/50 whitewash cures onto bark.`,
      };
    }
    if (weather.frostDays14d > 0) {
      return {
        status: 'go',
        badge: 'WEATHER GO',
        recommendation: `Frost coming (min ${weather.minTemp14dC}°C): prioritize southwest trunk whitewash today while dry (${weather.airTempC}°C) before freeze hits!`,
      };
    }
    return {
      status: 'go',
      badge: 'WEATHER GO',
      recommendation: `Good curing air (${weather.airTempC}°C • ${weather.relativeHumidityPct}% RH): ideal conditions for trunk whitewash & debris sanitation.`,
    };
  }

  if (guideType === 'irrigation_30_90') {
    const soilCycle = soilType === 'sandy' ? '5d' : soilType === 'clay' ? '10d' : '7d';
    if (weather.soilMoisturePct >= 76 || weather.totalRain14dMm >= 40) {
      return {
        status: 'hold',
        badge: 'HOLD • WEATHER RISK',
        recommendation: `30cm moisture at ${weather.soilMoisturePct}% with ${weather.totalRain14dMm} mm rain predicted: SKIP irrigation to avoid Phytophthora root rot.`,
      };
    }
    if (weather.soilMoisturePct <= 55) {
      return {
        status: 'go',
        badge: 'WEATHER GO',
        recommendation: `Root moisture (${weather.soilMoisturePct}%) is drying out (${weather.totalRain14dMm} mm rain ahead): run deep ${soilType} soak (${soilCycle} cycle) reaching 90 cm.`,
      };
    }
    return {
      status: 'caution',
      badge: 'ADJUST TIMING',
      recommendation: `Moisture ${weather.soilMoisturePct}% is healthy on ${soilType} soil (${soilCycle} interval); check 90cm probe before next soak.`,
    };
  }

  if (guideType === 'winter_manure_kp') {
    if (weather.totalRain14dMm >= 55) {
      return {
        status: 'hold',
        badge: 'HOLD • WEATHER RISK',
        recommendation: `Heavy winter storms ahead (${weather.totalRain14dMm} mm rain): hold spreading animal manure until storm runoff risk passes so nutrients stay in your orchard.`,
      };
    }
    if (weather.totalRain14dMm >= 10 && weather.totalRain14dMm <= 35) {
      return {
        status: 'go',
        badge: 'WEATHER GO',
        recommendation: `Ideal gentle rain window (${weather.totalRain14dMm} mm): spread well-rotted manure, Potassium & Phosphorus in 45–200 cm ring and incorporate lightly so rain moves K & P down.`,
      };
    }
    return {
      status: 'go',
      badge: 'WEATHER GO',
      recommendation: `Calm dry window (${weather.airTempC}°C): spread fully aged animal manure + K2SO4/P2O5 45–60 cm clear of trunk & work lightly 5–8 cm deep into soil.`,
    };
  }

  if (guideType === 'fertilizer_npk') {
    if (weather.totalRain14dMm >= 65) {
      return {
        status: 'hold',
        badge: 'HOLD • WEATHER RISK',
        recommendation: `Heavy rain incoming (${weather.totalRain14dMm} mm): hold ground Nitrogen so winter/spring downpours do not leach fertilizer past roots.`,
      };
    }
    if (weather.totalRain14dMm >= 10 && weather.totalRain14dMm <= 35) {
      return {
        status: 'go',
        badge: 'WEATHER GO',
        recommendation: `Light gentle rain ahead (${weather.totalRain14dMm} mm): ideal natural incorporation window after banding potassium/NPK around drip ring.`,
      };
    }
    return {
      status: 'go',
      badge: 'WEATHER GO',
      recommendation: `Safe window (${weather.airTempC}°C • ${weather.relativeHumidityPct}% RH): apply to 30–180 cm root ring and water in 20 mm.`,
    };
  }

  // harvest_hullsplit
  if (weather.rainDays14d >= 4 || weather.relativeHumidityPct >= 80) {
    return {
      status: 'caution',
      badge: 'ADJUST TIMING',
      recommendation: `Damp air (${weather.relativeHumidityPct}% RH, ${weather.rainDays14d} wet days): harvest & hull within 12–24h and start <43°C warm-air dryer immediately.`,
    };
  }
  return {
    status: 'go',
    badge: 'WEATHER GO',
    recommendation: `Dry harvest airflow (${weather.airTempC}°C • ${weather.relativeHumidityPct}% RH): clean hull split shaking and fast <43°C drying.`,
  };
}

export interface ExpectedBlockYieldSummary {
  treeAgeYears: number;
  isBearingAge: boolean;
  stageBadge: string;
  expectedNutsPerTree: number;
  expectedKgPerTree: number;
  expectedTotalNuts: number;
  expectedTotalKg: number;
  expectedKgPerHectare: number;
  treesPerHectare: number;
  agronomicNote: string;
}

const VARIETY_YIELD_MULTIPLIER: Record<WalnutTree['variety'], number> = {
  Chandler: 1.05,
  Howard: 1.04,
  Tulare: 1.02,
  Hartley: 0.94,
  Franquette: 0.85,
  'English Seedling': 0.8,
};

const CANOPY_DENSITY_MULTIPLIER: Record<'open' | 'standard' | 'dense', number> = {
  open: 0.9,
  standard: 1.0,
  dense: 1.1,
};

/**
 * Calculates age-, area-, variety-, and density-calibrated walnut yield expectations.
 * Walnut trees do not produce nuts until Years 4–5 (Years 1–3 return 0 expected nuts).
 */
export function computeExpectedOrchardBlockYield(params: {
  plantedYear: number;
  seasonYear: number;
  treeCount: number;
  areaHectares: number;
  variety: WalnutTree['variety'];
  canopyDensity: 'open' | 'standard' | 'dense';
}): ExpectedBlockYieldSummary {
  const safeArea = Math.max(0.1, params.areaHectares);
  const safeTrees = Math.max(1, params.treeCount);
  const treeAgeYears = Math.max(1, params.seasonYear - params.plantedYear);
  const treesPerHectare = Math.round(safeTrees / safeArea);

  if (treeAgeYears < 4) {
    return {
      treeAgeYears,
      isBearingAge: false,
      stageBadge: `Year ${treeAgeYears} • Non-Bearing Juvenile Phase (0 Nuts Until Year 4–5)`,
      expectedNutsPerTree: 0,
      expectedKgPerTree: 0,
      expectedTotalNuts: 0,
      expectedTotalKg: 0,
      expectedKgPerHectare: 0,
      treesPerHectare,
      agronomicNote:
        'Walnuts require 4–5 years to establish a deep taproot and scaffold framework before bearing commercial nuts. Focus on irrigation, whitewash, and canopy shaping (0 kg expected yield).',
    };
  }

  let baseNutsPerTree = 65;
  let stageBadge = `Year ${treeAgeYears} • Transition / First Bearing`;
  if (treeAgeYears === 4) {
    baseNutsPerTree = 65;
    stageBadge = 'Year 4 • First Light Nut Set (Early Bearing)';
  } else if (treeAgeYears === 5) {
    baseNutsPerTree = 165;
    stageBadge = 'Year 5 • Commercial Bearing Onset';
  } else if (treeAgeYears === 6) {
    baseNutsPerTree = 290;
    stageBadge = 'Year 6 • Ramping Canopy Production';
  } else if (treeAgeYears === 7) {
    baseNutsPerTree = 415;
    stageBadge = 'Year 7 • Full Commercial Canopy Bearing';
  } else if (treeAgeYears <= 9) {
    baseNutsPerTree = 540;
    stageBadge = `Year ${treeAgeYears} • High Commercial Production`;
  } else {
    baseNutsPerTree = 680;
    stageBadge = `Year ${treeAgeYears} • Mature Peak Production`;
  }

  const varietyFactor = VARIETY_YIELD_MULTIPLIER[params.variety] ?? 1.0;
  const densityFactor = CANOPY_DENSITY_MULTIPLIER[params.canopyDensity] ?? 1.0;
  // Overcrowding (> 400 trees/ha at 5m x 5m) reduces light per tree by ~12%
  const crowdingFactor = treesPerHectare > 400 ? 0.88 : 1.0;

  const expectedNutsPerTree = Math.round(
    baseNutsPerTree * varietyFactor * densityFactor * crowdingFactor
  );
  // Avg dry in-shell walnut ~12.8g
  const expectedKgPerTree = Number((expectedNutsPerTree * 0.0128).toFixed(1));
  const expectedTotalNuts = expectedNutsPerTree * safeTrees;
  const expectedTotalKg = Math.round(expectedKgPerTree * safeTrees);
  const expectedKgPerHectare = Math.round(expectedTotalKg / safeArea);

  return {
    treeAgeYears,
    isBearingAge: true,
    stageBadge,
    expectedNutsPerTree,
    expectedKgPerTree,
    expectedTotalNuts,
    expectedTotalKg,
    expectedKgPerHectare,
    treesPerHectare,
    agronomicNote:
      treesPerHectare > 400
        ? `High density (${treesPerHectare} trees/ha) reduces per-tree light penetration (-12%). Use Camera AI scans to verify actual canopy load.`
        : `Based on ${treeAgeYears}-year-old ${params.variety} stats at ${treesPerHectare} trees/ha. Update with Camera AI scans across quadrants for exact yield.`,
  };
}

export interface CareCycleCountdown {
  id: string;
  category: CareCategory;
  title: string;
  cycleName: string;
  countdownText: string;
  progressPct: number;
  nextActionText: string;
}

export interface GuidancePopupData {
  id: 'daily' | 'weekly';
  badge: string;
  title: string;
  subtitle: string;
  cycleHighlight: string;
  actionItems: string[];
  sensorTip: string;
}

export interface SensorEducationGuide {
  whatItMeans: string;
  howToIncrease: string;
  howToReduce: string;
  thresholdsSummary: string;
}

export interface SensorFourteenDayWarning {
  level: 'good' | 'watch' | 'danger';
  headline: string;
  growerAction: string;
}

export interface TuyaSensorNode {
  id: string;
  metricKey: 'moisture' | 'temperature' | 'sunlight' | 'weather';
  label: string;
  valueDisplay: string;
  numericValue: number;
  unit: string;
  subValueDisplay: string;
  statusLabel: 'Optimal' | 'Watch' | 'Alert';
  expectedForDateDisplay: string;
  expectedSeasonContext: string;
  goodRangeLabel: string;
  watchRangeLabel: string;
  dangerRangeLabel: string;
  educationGuide: SensorEducationGuide;
  fourteenDayForecast: SensorFourteenDayWarning;
  iconName: string;
  deviceModel: string;
  enabledOnFrontDisplay: boolean;
}

export interface SensorHealthVisual {
  level: 'good' | 'watch' | 'danger';
  shortText: 'GOOD' | 'WATCH' | 'DANGER';
  badgeText: 'GOOD • OPTIMAL' | 'WATCH • CAUTION' | 'DANGER • ACTION NEEDED';
  accentColor: string;
  bgColor: string;
  borderColor: string;
  textColor: string;
  pillBg: string;
}

export function evaluateAlertLevelColors(
  level: 'good' | 'watch' | 'danger'
): SensorHealthVisual {
  if (level === 'danger') {
    return {
      level: 'danger',
      shortText: 'DANGER',
      badgeText: 'DANGER • ACTION NEEDED',
      accentColor: '#DC2626',
      bgColor: '#FEF2F2',
      borderColor: '#FCA5A5',
      textColor: '#991B1B',
      pillBg: '#FEE2E2',
    };
  }
  if (level === 'watch') {
    return {
      level: 'watch',
      shortText: 'WATCH',
      badgeText: 'WATCH • CAUTION',
      accentColor: '#D97706',
      bgColor: '#FFFBEB',
      borderColor: '#FCD34D',
      textColor: '#92400E',
      pillBg: '#FEF3C7',
    };
  }
  return {
    level: 'good',
    shortText: 'GOOD',
    badgeText: 'GOOD • OPTIMAL',
    accentColor: '#15803D',
    bgColor: '#F0FDF4',
    borderColor: '#86EFAC',
    textColor: '#166534',
    pillBg: '#DCFCE7',
  };
}

export function evaluateSensorHealthColor(
  sensor: Pick<TuyaSensorNode, 'statusLabel'>
): SensorHealthVisual {
  if (sensor.statusLabel === 'Alert') return evaluateAlertLevelColors('danger');
  if (sensor.statusLabel === 'Watch') return evaluateAlertLevelColors('watch');
  return evaluateAlertLevelColors('good');
}

export function buildSensorEducationHelp(sensor: TuyaSensorNode) {
  return {
    title: `${sensor.label} — Grower Guide`,
    whatItDoes: `${sensor.educationGuide.whatItMeans} (Expected for today: ${sensor.expectedForDateDisplay} — ${sensor.expectedSeasonContext}.)`,
    howToDoIt: [
      `How to Increase (${sensor.label} Too Low): ${sensor.educationGuide.howToIncrease}`,
      `How to Reduce (${sensor.label} Too High / Risk): ${sensor.educationGuide.howToReduce}`,
      `14-Day Forecast Outlook — ${sensor.fourteenDayForecast.headline}: ${sensor.fourteenDayForecast.growerAction}`,
    ],
    whatToExpect: `Color Levels — GOOD (Green): ${sensor.goodRangeLabel} | WATCH (Amber): ${sensor.watchRangeLabel} | DANGER (Red): ${sensor.dangerRangeLabel}.`,
  };
}

export interface WalnutTree {
  id: string;
  name: string;
  variety: 'Chandler' | 'Hartley' | 'Franquette' | 'Howard' | 'Tulare' | 'English Seedling';
  plantedYear: number;
  canopyDensity: 'open' | 'standard' | 'dense';
  healthScore: number;
  lastCanopyCount: number;
  estimatedTotalNuts: number;
  estimatedWeightKg: number;
  avgNutDiameterMm: number;
  soilMoisturePct: number;
  lastScannedLabel: string;
}

export interface SharedTreeCardData {
  treeName: string;
  variety: string;
  treeAgeYears: number;
  scanMode: 'Canopy Yield Count' | 'Ground Harvest Finder' | 'Leaf & Husk Health';
  detectedInFrame: number;
  estimatedTotalNuts: number;
  estimatedYieldKg: number;
  avgNutSizeMm: number;
  careNote: string;
}

export interface ChatMessage {
  id: string;
  channelId: string;
  senderName: string;
  senderRole: string;
  senderRegion: string;
  timestamp: string;
  text: string;
  isOwn?: boolean;
  sharedCard?: SharedTreeCardData;
}

export interface CommunityChannel {
  id: string;
  name: string;
  topic: string;
  unreadCount: number;
}

export const TUYA_SENSOR_NODES: TuyaSensorNode[] = [
  {
    id: 'sensor-moisture-01',
    metricKey: 'moisture',
    label: 'Soil Moisture',
    valueDisplay: '68%',
    numericValue: 68,
    unit: '%',
    subValueDisplay: '30cm Root Zone',
    statusLabel: 'Optimal',
    expectedForDateDisplay: '60% – 72%',
    expectedSeasonContext: 'Mid-Nov Dormancy Entry',
    goodRangeLabel: '60% – 75% (Healthy root aeration)',
    watchRangeLabel: '48–59% dry or 76–84% wet',
    dangerRangeLabel: '<45% drought stress or >85% root/Phytophthora rot',
    educationGuide: {
      whatItMeans:
        'Measures water availability in the 30 cm feeder-root zone. Balanced autumn moisture keeps deep roots alive through winter without suffocating oxygen pores.',
      howToIncrease:
        'Run a deep drip cycle (6–10 hrs) wetting the drip-line ring 30 cm outside the trunk collar, and spread 8 cm of compost/woodchip mulch to lock moisture in.',
      howToReduce:
        'Shut off drip valves immediately, pull soggy mulch back 30 cm from the trunk crown, and cut shallow row drainage channels so standing water exits rapidly.',
      thresholdsSummary: 'Green 60–75% | Amber 48–59% / 76–84% | Red <45% / >85%',
    },
    fourteenDayForecast: {
      level: 'watch',
      headline: '14-Day Forecast: 34 mm Rain Expected (Days 5–8)',
      growerAction:
        'Skip deep irrigation after Day 4 and check row drainage before winter rain arrives.',
    },
    iconName: 'water',
    deviceModel: 'Smart Soil Probe • Zone A',
    enabledOnFrontDisplay: true,
  },
  {
    id: 'sensor-temp-01',
    metricKey: 'temperature',
    label: 'Orchard Temp',
    valueDisplay: '14.2°C',
    numericValue: 14.2,
    unit: '°C',
    subValueDisplay: 'Soil: 11.8°C • Chill Active',
    statusLabel: 'Optimal',
    expectedForDateDisplay: '6.0°C – 15.0°C',
    expectedSeasonContext: 'Nov Chill Accumulation',
    goodRangeLabel: '2°C – 16°C (Chill Hours 0–7.2°C active)',
    watchRangeLabel: '-1°C to 1.9°C frost risk or 17°C–22°C warm',
    dangerRangeLabel: '<-2°C trunk freeze damage or >23°C chill reversal',
    educationGuide: {
      whatItMeans:
        'Tracks orchard canopy air & soil temperature. Walnuts need 700–1,000 cumulative Chill Hours between 0°C and 7.2°C in winter so spring buds break evenly.',
      howToIncrease:
        'To raise block temperature on frost nights (<-1°C): run under-tree micro-sprinklers before dawn (latent heat release), keep soil damp and weed-free to absorb daytime sun, and use wind machines in low pockets.',
      howToReduce:
        'To cool trunks/canopy during unseasonal heat (>22°C): paint young southwest trunks with 50/50 white latex sunscald paint, spray white kaolin clay in summer, and keep alley cover crops growing for evaporative cooling.',
      thresholdsSummary: 'Green 2–16°C | Amber -1–2°C / 17–22°C | Red <-2°C / >23°C',
    },
    fourteenDayForecast: {
      level: 'danger',
      headline: '14-Day Forecast: Sub-Zero Frost Night (-1.8°C on Day 6)',
      growerAction:
        'Finish 50/50 white latex trunk whitewash on young trees and avoid pruning 48h before freeze.',
    },
    iconName: 'thermometer',
    deviceModel: 'Orchard Climate Sensor',
    enabledOnFrontDisplay: true,
  },
  {
    id: 'sensor-sun-01',
    metricKey: 'sunlight',
    label: 'Sunlight & UV',
    valueDisplay: '48.5 klux',
    numericValue: 48.5,
    unit: 'klux',
    subValueDisplay: 'UV Index 4 • Canopy Clear',
    statusLabel: 'Optimal',
    expectedForDateDisplay: '35 – 55 klux',
    expectedSeasonContext: 'Nov Leaf-Drop Light Window',
    goodRangeLabel: '35 – 60 klux (UV 3–6 optimal)',
    watchRangeLabel: '20–34 klux shaded spurs or UV 7–8',
    dangerRangeLabel: '<18 klux interior spur dieback or UV 9+ husk sunburn',
    educationGuide: {
      whatItMeans:
        'Measures photosynthetically useful light reaching fruiting spurs. Walnut buds starve in deep shade below 20 klux, while extreme UV >8 with >37°C heat scorches kernels.',
      howToIncrease:
        'Perform winter dormant selective thinning on crowded upper water-sprouts and maintain 5m × 5m+ spacing so sunlight punches into lower fruiting branches.',
      howToReduce:
        'During high-UV summer waves, apply kaolin clay reflectant spray over exposed upper hulls, whitewash young southwest trunks, and keep root moisture optimal for evaporative leaf cooling.',
      thresholdsSummary: 'Green 35–60 klux | Amber 20–34 klux / UV 7–8 | Red <18 klux / UV 9+',
    },
    fourteenDayForecast: {
      level: 'good',
      headline: '14-Day Forecast: 9 Clear Days (Avg 42 klux • UV 3–4)',
      growerAction:
        'Ideal dry light window for post-harvest leaf cleanup and marking shaded interior scaffolds.',
    },
    iconName: 'sunny',
    deviceModel: 'Solar & UV Light Sensor',
    enabledOnFrontDisplay: true,
  },
  {
    id: 'sensor-weather-01',
    metricKey: 'weather',
    label: 'Weather & RH',
    valueDisplay: '71% RH',
    numericValue: 71,
    unit: '% RH',
    subValueDisplay: 'Dew Caution • 1016 hPa',
    statusLabel: 'Watch',
    expectedForDateDisplay: '48% – 66% RH',
    expectedSeasonContext: 'Dry Whitewash & Sanitation Window',
    goodRangeLabel: '45% – 66% RH (Fast bark/leaf drying)',
    watchRangeLabel: '67% – 82% RH dew fog or <40% dry wind',
    dangerRangeLabel: '>85% RH wet canopy (Walnut Blight/mold) or <25% RH',
    educationGuide: {
      whatItMeans:
        'Monitors canopy relative humidity & barometric pressure. Prolonged >75% RH holds dew on bark and nuts, triggering Xanthomonas Walnut Blight and mold.',
      howToIncrease:
        'If air drops below 35% RH in hot dry winds: irrigate alleys gently, pulse under-tree micro-sprinklers at dawn, and leave mowed grassy orchard alleys rather than bare dust.',
      howToReduce:
        'If RH rises above 70% RH: clear fallen hulls/leaves promptly, prune low skirt limbs (<1.2 m) and dense centers for wind airflow, and avoid pruning or trunk painting during wet fog.',
      thresholdsSummary: 'Green 45–66% RH | Amber 67–82% RH | Red >85% RH / <25% RH',
    },
    fourteenDayForecast: {
      level: 'watch',
      headline: '14-Day Forecast: 4 High-Humidity Fog Days (>84% RH)',
      growerAction:
        'Remove fallen dark hulls before Day 5 damp period to reduce overwintering Walnut Blight spores.',
    },
    iconName: 'partly-sunny',
    deviceModel: 'Orchard Weather Station',
    enabledOnFrontDisplay: true,
  },
];

export const CARE_CYCLES_COUNTDOWNS: CareCycleCountdown[] = [
  {
    id: 'cycle-water',
    category: 'watering',
    title: 'Watering Cycle',
    cycleName: 'Deep Root Moisture Check',
    countdownText: 'In 2d 14h',
    progressPct: 72,
    nextActionText: 'Root probe at 68% — next deep soak in 2 days',
  },
  {
    id: 'cycle-feed',
    category: 'feeding',
    title: 'Feeding Cycle',
    cycleName: 'Autumn Root Potash & Mulch',
    countdownText: 'In 5 Days',
    progressPct: 55,
    nextActionText: 'Potassium sulfate + organic compost ring',
  },
  {
    id: 'cycle-winter',
    category: 'winter',
    title: 'Winter & Pruning',
    cycleName: 'Trunk Whitewash & Chill Hours',
    countdownText: 'In 3 Days',
    progressPct: 80,
    nextActionText: '184 / 800 Chill Hrs • Paint young trunks before frost',
  },
];

export const GUIDANCE_POPUPS: Record<'daily' | 'weekly', GuidancePopupData> = {
  daily: {
    id: 'daily',
    badge: 'DAILY ORCHARD BRIEFING',
    title: 'Today’s Walnut Care & Sensor Guidance',
    subtitle: 'Morning Orchard Check-in',
    cycleHighlight: 'Watering Countdown: 2d 14h remaining • Winter Whitewash in 3 days',
    actionItems: [
      '💧 Watering: Soil moisture is 68% at 30cm depth. No irrigation needed today.',
      '❄️ Winter Prep: Clear remaining dark walnut hulls around Tree #01 & #02 to protect against overwintering pests.',
      '📷 Camera Tip: Use Find Fallen mode if any late windfall walnuts remain under fallen leaves.',
    ],
    sensorTip: 'Orchard Weather Station reports dry conditions (62% RH, 14.2°C) — ideal window for trunk whitewashing.',
  },
  weekly: {
    id: 'weekly',
    badge: 'WEEKLY CARE DIGEST',
    title: '7-Day Walnut Care Cycle & Feed Plan',
    subtitle: 'Weekly Orchard Schedule & Countdown Summary',
    cycleHighlight: '3 Active Care Countdowns • Orchard Synced',
    actionItems: [
      '📅 Day 3 Countdown: Apply 50/50 white latex sunscald paint on southwest trunks of young trees.',
      '🧪 Day 5 Countdown: Apply post-harvest Potassium & compost mulch around drip line before winter rains.',
      '✂️ Pruning Lookahead: Avoid pruning on wet November days; wait for mid-winter dry dormancy.',
    ],
    sensorTip: 'Cumulative Winter Chill Hours increased by +38 hrs this week (Total: 184 / 800 hrs for Chandler).',
  },
};

export const PHENOLOGY_STAGES = [
  {
    id: 'winter_dormancy',
    title: 'Winter Care & Dormancy',
    months: 'Dec – Feb',
    summary: 'Chill hour accumulation (700–1,000 hrs), structural dormant pruning, trunk sunscald whitewashing & delayed-dormant oil spray.',
    progressPct: 100,
    active: true,
  },
  {
    id: 'spring_budbreak',
    title: 'Budbreak, Pollination & Spring Feed',
    months: 'Mar – May',
    summary: 'Catkin elongation, pistillate bloom, Frost Watch alerts, Nitrogen + Zinc + Boron foliar feeding & Walnut Blight protection.',
    progressPct: 0,
    active: false,
  },
  {
    id: 'summer_sizing',
    title: 'Nut Sizing, Shell Hardening & Deep Watering',
    months: 'Jun – Aug',
    summary: 'Peak evapotranspiration water demand, kernel fill, Husk Fly trap checks, and mid-summer NPK split feeding.',
    progressPct: 0,
    active: false,
  },
  {
    id: 'autumn_harvest',
    title: 'Hull Split, Harvest & Ground Picking',
    months: 'Sep – Nov',
    summary: 'AI Canopy Yield final count, shaking at 80% hull split, Ground Harvest Finder picking & warm-air nut drying (<43°C).',
    progressPct: 0,
    active: false,
  },
] as const;

export const INITIAL_TREES: WalnutTree[] = [
  {
    id: 'tree-01',
    name: 'Tree #01 • North Grove',
    variety: 'Chandler',
    plantedYear: 2019,
    canopyDensity: 'standard',
    healthScore: 96,
    lastCanopyCount: 248,
    estimatedTotalNuts: 384,
    estimatedWeightKg: 4.8,
    avgNutDiameterMm: 36.4,
    soilMoisturePct: 68,
    lastScannedLabel: '2 days ago',
  },
  {
    id: 'tree-02',
    name: 'Tree #02 • Creek Side',
    variety: 'Hartley',
    plantedYear: 2017,
    canopyDensity: 'dense',
    healthScore: 92,
    lastCanopyCount: 312,
    estimatedTotalNuts: 560,
    estimatedWeightKg: 7.1,
    avgNutDiameterMm: 38.1,
    soilMoisturePct: 74,
    lastScannedLabel: '4 days ago',
  },
  {
    id: 'tree-03',
    name: 'Tree #03 • Sunny Slope',
    variety: 'Franquette',
    plantedYear: 2021,
    canopyDensity: 'open',
    healthScore: 98,
    lastCanopyCount: 140,
    estimatedTotalNuts: 189,
    estimatedWeightKg: 2.3,
    avgNutDiameterMm: 35.0,
    soilMoisturePct: 61,
    lastScannedLabel: 'Yesterday',
  },
];

export const INITIAL_CARE_TASKS: CareTask[] = [
  // ========================
  // YEAR 7 (2026/27) — COMPLETE 12-MONTH REPEATING CHANDLER ANNUAL CARE PLAN
  // Ordered cleanly by sortOrderDate (nearest/overdue date first; completed items sink to bottom)
  // ========================
  {
    id: 'task-y7-winter-sanitation',
    title: 'Nov Action: Hull Cleanup & 50/50 Southwest Trunk Whitewash',
    category: 'winter',
    visualGuideType: 'winter_whitewash',
    isAnnualRepeating: true,
    lifecyclePhaseLabel: 'OVERDUE / DUE NOW • ANNUAL REPEAT (NOV)',
    repeatCycleDetail:
      'Repeats every November on a dry day (<70% RH, >5°C) before sunny winter frosts split dark young bark.',
    seasonYear: 2026,
    treeAgeYear: 7,
    treeStageTitle: 'Year 7 (2026/27) • Repeating Chandler Annual Care Plan',
    sortOrderDate: '2026-11-18',
    seasonLabel: 'Annual Winter Protection',
    monthRange: 'Nov 18',
    dueDateLabel: 'Nov 18, 2026 • Annual Repeat',
    countdownLabel: 'Overdue • Mark Done',
    cycleIntervalLabel: 'Annual Repeat (Nov)',
    completed: false,
    pushNotificationEnabled: true,
    priority: 'high',
    description:
      'Clear 100% of darkened fallen hulls/leaves around trunks to stop overwintering Walnut Blight spores, and coat South/Southwest trunks with 50/50 flat white interior latex paint.',
    dosageOrTip:
      'Mix 50% flat white water-based interior latex + 50% water (~0.25 L/tree) up to first branch fork.',
    dummyGuide: {
      whenAndRepeatCycle:
        'Annual Repeat: Every November as leaves drop on dry days (<70% RH, >5°C) before sub-zero sunny afternoons.',
    },
  },
  {
    id: 'task-y7-winter-potash',
    title: 'Dec Winter Feed (1 of 2): Well-Rotted Animal Manure + Base Potassium (K) & Phosphorus (P)',
    category: 'feeding',
    visualGuideType: 'winter_manure_kp',
    isAnnualRepeating: true,
    lifecyclePhaseLabel: 'WINTER BASE FEED (DEC -> PRE-SPRING FEB CUTOFF)',
    repeatCycleDetail:
      'Dec (Window 1) or Jan–Mid Feb (Window 2): Band aged cow/sheep/poultry manure + K & P so winter rain carries immobile K/P to 30–90 cm roots. NEVER spread fresh manure or synthetic Urea in winter.',
    seasonYear: 2026,
    treeAgeYear: 7,
    treeStageTitle: 'Year 7 (2026/27) • Repeating Chandler Annual Care Plan',
    sortOrderDate: '2026-12-12',
    seasonLabel: 'Winter Manure + K & P Base',
    monthRange: 'Dec 12',
    dueDateLabel: 'Dec 12, 2026 • Winter Base Feed',
    countdownLabel: 'Upcoming',
    cycleIntervalLabel: 'Winter Base (Dec -> Mid-Feb)',
    completed: false,
    pushNotificationEnabled: true,
    priority: 'medium',
    description:
      'Post-harvest natural soil builder: band fully composted (6–12+ mo aged) animal manure + Potassium Sulfate (K2SO4) & Phosphorus (P2O5) in the 45–200 cm canopy ring ahead of gentle winter rains.',
    dosageOrTip:
      'Mature Chandler: 40–60 kg cow/sheep manure OR 10–15 kg aged poultry/tree + 0.7–1.4 kg K2SO4 • Keep 45–60 cm clear around trunk bark!',
    dummyGuide: {
      whenAndRepeatCycle:
        'Apply post-harvest Nov/Dec OR complete before mid-February (>120 days before harvest). Synthetic fast Nitrogen (May–Aug 4 splits) should be reduced ~20–30% when winter manure is applied.',
    },
  },
  {
    id: 'task-y7-chill-audit',
    title: 'Jan Repeat: Chill Hours Audit (700–1,000h) & Delayed-Dormant Oil',
    category: 'winter',
    visualGuideType: 'winter_whitewash',
    isAnnualRepeating: true,
    lifecyclePhaseLabel: 'ANNUAL REPEAT (JAN • CHILL & SCALE)',
    repeatCycleDetail:
      'Verify cumulative hours between 0°C–7.2°C (Chandler goal: 700–1,000 hrs) before spraying dormant oil.',
    seasonYear: 2026,
    treeAgeYear: 7,
    treeStageTitle: 'Year 7 (2026/27) • Repeating Chandler Annual Care Plan',
    sortOrderDate: '2027-01-20',
    seasonLabel: 'Annual Chill Audit',
    monthRange: 'Jan 20',
    dueDateLabel: 'Jan 20, 2027 • Annual Repeat',
    countdownLabel: 'Upcoming',
    cycleIntervalLabel: 'Annual Repeat (Jan)',
    completed: false,
    pushNotificationEnabled: true,
    priority: 'high',
    description:
      'Check cumulative winter Chill Hours so flowers synchronize in spring; apply 1.5% dormant oil on scale/mite hot spots before bud swell.',
    dosageOrTip:
      'Spray 1.5% horticultural oil ONLY when air stays above 4°C for 24h with zero frost/rain forecast.',
  },
  {
    id: 'task-y7-feb-pre-spring-manure-kp',
    title: 'Early Feb Pre-Spring Feed (2 of 2): Final Winter Manure Incorporation & Soil pH Check',
    category: 'feeding',
    visualGuideType: 'winter_manure_kp',
    isAnnualRepeating: true,
    lifecyclePhaseLabel: 'PRE-SPRING MANURE CUTOFF (MID-FEB DEADLINE)',
    repeatCycleDetail:
      'Final winter opportunity before spring budswell! If December manure/K-P was skipped, finish incorporating well-rotted manure by mid-Feb (>120 days before harvest). Wait until May for Urea/Nitrate N.',
    seasonYear: 2026,
    treeAgeYear: 7,
    treeStageTitle: 'Year 7 (2026/27) • Repeating Chandler Annual Care Plan',
    sortOrderDate: '2027-02-10',
    seasonLabel: 'Pre-Spring Manure Cutoff',
    monthRange: 'Feb 10',
    dueDateLabel: 'Feb 10, 2027 • Pre-Spring Cutoff',
    countdownLabel: 'Upcoming',
    cycleIntervalLabel: 'Winter Feed Cutoff (Mid-Feb)',
    completed: false,
    pushNotificationEnabled: true,
    priority: 'medium',
    description:
      'Complete any missed winter composted manure or Phosphorus/Potassium application 4–6 weeks before spring leaf-out, lightly disk 5–8 cm to lock nitrogen in humus, and check soil pH (target 6.0–7.5).',
    dosageOrTip:
      'Finish >120 days before autumn harvest • Keep 45–60 cm clear of trunk • Credit ~20–30% N toward May–Aug splits.',
  },
  {
    id: 'task-y7-dormant-pruning',
    title: 'Late Feb Repeat: Structural & Light-Window Dormant Pruning',
    category: 'pruning',
    visualGuideType: 'pruning',
    isAnnualRepeating: true,
    lifecyclePhaseLabel: 'ANNUAL REPEAT (LATE FEB – MAR)',
    repeatCycleDetail:
      'Prune ONCE per year in late Feb/early Mar on dry days (>4°C). Never cut in early winter freeze.',
    seasonYear: 2026,
    treeAgeYear: 7,
    treeStageTitle: 'Year 7 (2026/27) • Repeating Chandler Annual Care Plan',
    sortOrderDate: '2027-02-25',
    seasonLabel: 'Annual Dormant Pruning',
    monthRange: 'Feb 25',
    dueDateLabel: 'Feb 25, 2027 • Annual Repeat',
    countdownLabel: 'Upcoming',
    cycleIntervalLabel: 'Annual Repeat (Late Feb)',
    completed: false,
    pushNotificationEnabled: true,
    priority: 'high',
    description:
      'Using UC Davis "No-Heading" pruning, thin ONLY shaded interior crossing limbs & low shaker wood (<1.5 m) using clean branch-collar cuts.',
    dosageOrTip:
      'Max <10–15% bearing wood cut • Keep 4–6 spiral scaffolds 20–30 cm apart • Wipe blades with 70% alcohol.',
  },
  {
    id: 'task-y7-spring-zn-b-blight',
    title: 'Apr Repeat: Budbreak Zinc + Boron Foliar & Pre-Rain Blight Shield',
    category: 'feeding',
    visualGuideType: 'fertilizer_npk',
    isAnnualRepeating: true,
    lifecyclePhaseLabel: 'ANNUAL REPEAT (APR • POLLINATION & BLIGHT)',
    repeatCycleDetail:
      'Foliar Zinc + Boron at 5–10 cm green shoots for nut set; Copper + Mancozeb strictly before spring rains.',
    seasonYear: 2026,
    treeAgeYear: 7,
    treeStageTitle: 'Year 7 (2026/27) • Repeating Chandler Annual Care Plan',
    sortOrderDate: '2027-04-05',
    seasonLabel: 'Spring Bloom & Blight',
    monthRange: 'Apr 05',
    dueDateLabel: 'Apr 05, 2027 • Annual Repeat',
    countdownLabel: 'Upcoming',
    cycleIntervalLabel: 'Annual Repeat (Apr)',
    completed: false,
    pushNotificationEnabled: true,
    priority: 'high',
    description:
      'Protect emerging flowers from rain-splashed Walnut Blight and feed Zinc + Boron through young leaves to boost fertilization & kernel set.',
    dosageOrTip:
      '3–5 kg Zinc Sulfate/ha + 1 kg actual Boron/ha foliar (ONLY if leaf <36 ppm; toxic above 300 ppm!).',
  },
  {
    id: 'task-y7-may-water-start',
    title: 'May WATER START (1 of 5): Check 30cm/90cm Soil & First Spring Soak',
    category: 'watering',
    visualGuideType: 'irrigation_30_90',
    isAnnualRepeating: true,
    lifecyclePhaseLabel: 'WATER START POINT (MAY -> REPEATS UNTIL SEPT STOP)',
    repeatCycleDetail:
      'WATER CYCLE: Start mid-May -> Repeat Jun, Jul, Aug -> FINAL STOP Mid-Sept! May Mild: 1x every 14d (6–8h drip = 150–220 L/tree) once 30cm drops <65%.',
    seasonYear: 2026,
    treeAgeYear: 7,
    treeStageTitle: 'Year 7 (2026/27) • Repeating Chandler Annual Care Plan',
    sortOrderDate: '2027-05-10',
    seasonLabel: 'Water Start (Month 1/5)',
    monthRange: 'May 10',
    dueDateLabel: 'May 10, 2027 • Water Start',
    countdownLabel: 'Starts in May',
    cycleIntervalLabel: 'May -> Sep Cycle (1 of 5)',
    completed: false,
    pushNotificationEnabled: true,
    priority: 'high',
    description:
      'Do NOT turn on heavy water while winter soil is wet! Start first controlled drip soak in mid-to-late May once the 30 cm probe drops below 65%.',
    dosageOrTip:
      'May Rate: ~150–220 L/mature tree every 10–14 days (Sandy 5–7d) • Keep 0–30 cm trunk collar dry!',
  },
  {
    id: 'task-y7-may-n-split1',
    title: 'May FEED START (1 of 4): First 25% Nitrogen Split & Drip K Boost',
    category: 'feeding',
    visualGuideType: 'fertilizer_npk',
    isAnnualRepeating: true,
    lifecyclePhaseLabel: 'FEED START POINT (MAY -> REPEATS JUN, JUL -> STOP AUG)',
    repeatCycleDetail:
      'FEED CYCLE: 4 Equal Monthly Splits -> May (25%) -> Jun (25%) -> Jul (25%) -> STOP Mid-Aug (25%). Inject in final 1/3 of irrigation set.',
    seasonYear: 2026,
    treeAgeYear: 7,
    treeStageTitle: 'Year 7 (2026/27) • Repeating Chandler Annual Care Plan',
    sortOrderDate: '2027-05-15',
    seasonLabel: 'Feed Start (Split 1/4)',
    monthRange: 'May 15',
    dueDateLabel: 'May 15, 2027 • N Split 1/4',
    countdownLabel: 'Feed Split 1 of 4',
    cycleIntervalLabel: 'May -> Aug N Cycle (1 of 4)',
    completed: false,
    pushNotificationEnabled: true,
    priority: 'high',
    description:
      'Start the 4-split Nitrogen calendar now (earlier April N leaches away). Apply 25% of annual budget around the 30–180 cm root ring.',
    dosageOrTip:
      'Mature Chandler: ~250–300 g actual N + 250 g K2O/tree (Split 1 of 4) • Young Y1–3: ~60–100 g N.',
  },
  {
    id: 'task-y7-jun-water-n2',
    title: 'Jun REPEAT (Water 2/5 & Feed 2/4): Shell-Sizing Deep Soak + N Split #2',
    category: 'watering',
    visualGuideType: 'irrigation_30_90',
    isAnnualRepeating: true,
    lifecyclePhaseLabel: 'MONTHLY REPEAT (JUNE • SHELL SIZE LOCKED EARLY JULY)',
    repeatCycleDetail:
      'JUN SCHEDULE: Water at least 2x every 14 days (8–10h drip = 300–400 L/tree); Hot >32°C: 3x every 14d + 2nd 25% Nitrogen/K split.',
    seasonYear: 2026,
    treeAgeYear: 7,
    treeStageTitle: 'Year 7 (2026/27) • Repeating Chandler Annual Care Plan',
    sortOrderDate: '2027-06-12',
    seasonLabel: 'June Repeat (Water 2/5)',
    monthRange: 'Jun 12',
    dueDateLabel: 'Jun 12, 2027 • Monthly Repeat',
    countdownLabel: 'Water 2/5 + N Split 2/4',
    cycleIntervalLabel: 'May -> Sep Cycle (2 of 5)',
    completed: false,
    pushNotificationEnabled: true,
    priority: 'high',
    description:
      'Walnut shell dimensions permanently lock by early July! Keep 30 cm at 60–75% and verify 90 cm storage tank stays >50% alongside Nitrogen Split #2.',
    dosageOrTip:
      'Run 8–10h drip every 7–10d (Loam) / 5–7d (Sandy/Hot) + inject Split 2 of 4 (~250g N/tree) in final third.',
  },
  {
    id: 'task-y7-jul-leaf-n3',
    title: 'Jul PEAK REPEAT (Water 3/5 & Feed 3/4): Peak Water, N Split #3 & Leaf Test',
    category: 'feeding',
    visualGuideType: 'fertilizer_npk',
    isAnnualRepeating: true,
    lifecyclePhaseLabel: 'PEAK SUMMER REPEAT (JULY • WATER 3/5 + 100-LEAF TEST)',
    repeatCycleDetail:
      'JUL WATER: Normal weather at least 2x every 14d (10h drip); Hot >35°C: at least 3x every 10d (10h drip = ~200 L/tree/day)! + 3rd 25% N/K split + July Leaf Lab Test.',
    seasonYear: 2026,
    treeAgeYear: 7,
    treeStageTitle: 'Year 7 (2026/27) • Repeating Chandler Annual Care Plan',
    sortOrderDate: '2027-07-12',
    seasonLabel: 'July Peak (Feed 3/4)',
    monthRange: 'Jul 12',
    dueDateLabel: 'Jul 12, 2027 • Peak Repeat',
    countdownLabel: 'Water 3/5 + Feed 3/4',
    cycleIntervalLabel: 'May -> Aug N Cycle (3 of 4)',
    completed: false,
    pushNotificationEnabled: true,
    priority: 'high',
    description:
      'Peak heat kernel-fill month! Meet daily ET water demand, apply 3rd Nitrogen Split (25%), and collect 100 sunny middle leaflets for UC Davis tissue lab audit.',
    dosageOrTip:
      'Leaf Targets: N 2.2–3.2% • K >1.2% • Zn >=20 ppm • B 36–200 ppm | Hot >35°C = ~200 L/mature tree/day.',
  },
  {
    id: 'task-y7-aug-water-n4-cutoff',
    title: 'Aug FINAL FEED CUTOFF (Water 4/5 & Feed 4/4 STOP): Peak Water + Final N',
    category: 'watering',
    visualGuideType: 'irrigation_30_90',
    isAnnualRepeating: true,
    lifecyclePhaseLabel: 'FINAL NITROGEN STOP (AUG) • WATER CONTINUES TO SEPT',
    repeatCycleDetail:
      'AUG WATER: Normal weather at least 2x every 14d (8–10h drip); Hot >35°C: at least 3x every 10d (10h drip)! FEED CUTOFF: Final 25% N Split #4 — STOP NITROGEN AFTER MID-AUG!',
    seasonYear: 2026,
    treeAgeYear: 7,
    treeStageTitle: 'Year 7 (2026/27) • Repeating Chandler Annual Care Plan',
    sortOrderDate: '2027-08-10',
    seasonLabel: 'Water 4/5 + Final N Stop',
    monthRange: 'Aug 10',
    dueDateLabel: 'Aug 10, 2027 • Final N Cutoff',
    countdownLabel: 'Final N Split (STOP Aug 15)',
    cycleIntervalLabel: 'May -> Aug N Cutoff',
    completed: false,
    pushNotificationEnabled: true,
    priority: 'high',
    description:
      'Apply the 4th & FINAL 25% Nitrogen split by mid-August (late N pushes soft twigs that freeze in winter). Keep deep 90 cm water full & spray Kaolin clay if >35°C.',
    dosageOrTip:
      'STOP all Nitrogen after mid-Aug! Spray 5–6% white Kaolin if >35°C to prevent dark sunburned kernels.',
  },
  {
    id: 'task-y7-sep-final-water-stop',
    title: 'Sep FINAL WATER CUTOFF (Water 5/5 STOP): 80% Hull Split Taper & Dry-Down',
    category: 'watering',
    visualGuideType: 'irrigation_30_90',
    isAnnualRepeating: true,
    lifecyclePhaseLabel: 'FINAL WATER STOP POINT (END WATERING MID-SEPT)',
    repeatCycleDetail:
      'SEPT WATER CUTOFF: Give 1 light 4–6h taper soak in early Sept (~50% water), then STOP IRRIGATION 7–10 days before harvest shake so green hulls split clean!',
    seasonYear: 2026,
    treeAgeYear: 7,
    treeStageTitle: 'Year 7 (2026/27) • Repeating Chandler Annual Care Plan',
    sortOrderDate: '2027-09-12',
    seasonLabel: 'Final Watering Cutoff',
    monthRange: 'Sep 12',
    dueDateLabel: 'Sep 12, 2027 • Last Water Stop',
    countdownLabel: 'Final Water & Cutoff',
    cycleIntervalLabel: 'May -> Sep Cycle (5 of 5 STOP)',
    completed: false,
    pushNotificationEnabled: true,
    priority: 'high',
    description:
      'Last watering step of the May–Sept irrigation cycle! Gently taper water at ~80% green hull split, then shut pumps off 7–10 days before mechanical shaking.',
    dosageOrTip:
      'Late Sept overwatering glues green hulls to shells & causes kernel mold — optional light post-harvest Oct rinse if bone dry.',
  },
  {
    id: 'task-y7-hull-harvest',
    title: 'Oct 2026 Completed: 80% Hull Split Shake, 24h Hulling & <43°C Drying',
    category: 'harvest',
    visualGuideType: 'harvest_hullsplit',
    isAnnualRepeating: true,
    lifecyclePhaseLabel: 'COMPLETED • HARVEST ARCHIVE',
    seasonYear: 2026,
    treeAgeYear: 7,
    treeStageTitle: 'Year 7 (2026/27) • Repeating Chandler Annual Care Plan',
    sortOrderDate: '2026-10-05',
    seasonLabel: 'Autumn Harvest',
    monthRange: 'Oct 05',
    dueDateLabel: 'Oct 05, 2026 • Annual Repeat',
    countdownLabel: 'Completed • Verified',
    cycleIntervalLabel: 'Annual Repeat (Sep/Oct)',
    completed: true,
    pushNotificationEnabled: true,
    priority: 'high',
    description:
      'Harvested at 80% clean hull split, de-hulled & washed within 24h, and dried strictly below 43°C (110°F) down to 8.0% kernel moisture.',
    dosageOrTip:
      'Dryer max 43°C (110°F) -> Target 8.0% kernel moisture -> Used Camera Ground Finder after picking.',
  },
  {
    id: 'task-y7-kernel-npk-2026',
    title: 'Aug 2026 Completed: Final Summer Nitrogen Cutoff & Peak 90cm Drip',
    category: 'feeding',
    visualGuideType: 'fertilizer_npk',
    isAnnualRepeating: true,
    lifecyclePhaseLabel: 'COMPLETED • SUMMER 2026 ARCHIVE',
    seasonYear: 2026,
    treeAgeYear: 7,
    treeStageTitle: 'Year 7 (2026/27) • Repeating Chandler Annual Care Plan',
    sortOrderDate: '2026-08-15',
    seasonLabel: 'Summer 2026 Feed',
    monthRange: 'Aug 15',
    dueDateLabel: 'Aug 15, 2026',
    countdownLabel: 'Completed',
    cycleIntervalLabel: '2026 Summer Feed Done',
    completed: true,
    pushNotificationEnabled: true,
    priority: 'medium',
    description:
      'Completed August 2026 final Nitrogen split cutoff & peak summer drip irrigation ahead of hull split.',
    dosageOrTip: 'Final 2026 N + Potassium sulfate applied evenly in 30–180 cm root ring.',
  },
];

export const COMMUNITY_CHANNELS: CommunityChannel[] = [
  { id: 'general-growers', name: '#general-growers', topic: 'Orchard introductions, regional weather & daily walnut talk', unreadCount: 3 },
  { id: 'yield-counts', name: '#yield-counts', topic: 'Share tree canopy counts, ground picks & harvest weight checks', unreadCount: 5 },
  { id: 'pruning-and-training', name: '#pruning-and-training', topic: 'Central leader shaping, dormant cuts & canopy light management', unreadCount: 0 },
  { id: 'watering-and-feeding', name: '#watering-and-feeding', topic: 'NPK schedules, Zinc/Boron sprays & soil moisture logs', unreadCount: 2 },
  { id: 'pest-and-blight-sos', name: '#pest-and-blight-sos', topic: 'Walnut blight, husk fly traps & frost damage diagnosis', unreadCount: 1 },
];

export const INITIAL_CHAT_MESSAGES: ChatMessage[] = [
  {
    id: 'msg-1',
    channelId: 'yield-counts',
    senderName: 'Emre K.',
    senderRole: 'Chandler Grower • 45 Trees',
    senderRegion: 'Bursa / Zone 8b',
    timestamp: '10:14 AM',
    text: 'Just finished scanning Row 2 with the 4-quadrant Canopy Counter before our final shake! The estimate was within 4% of our dried crate weight.',
    sharedCard: {
      treeName: 'Tree #01 • North Grove',
      variety: 'Chandler',
      treeAgeYears: 7,
      scanMode: 'Canopy Yield Count',
      detectedInFrame: 248,
      estimatedTotalNuts: 384,
      estimatedYieldKg: 4.8,
      avgNutSizeMm: 36.4,
      careNote: 'Spring Zn+B spray + 10-day summer deep drip schedule',
    },
  },
  {
    id: 'msg-2',
    channelId: 'yield-counts',
    senderName: 'Elena V.',
    senderRole: 'Homestead Orchardist',
    senderRegion: 'Sacramento Valley / Zone 9',
    timestamp: '10:22 AM',
    text: 'That 36.4mm average nut size is awesome! The Ground Finder mode saved us at least an hour yesterday spotting dark-hulled walnuts hidden under wet oak and walnut leaves.',
  },
  {
    id: 'msg-3',
    channelId: 'general-growers',
    senderName: 'Marcus D.',
    senderRole: 'Franquette & Hartley Grower',
    senderRegion: 'Oregon / Zone 8a',
    timestamp: 'Yesterday',
    text: 'Starting our post-harvest cleanup and trunk whitewashing this weekend before the first November hard frost arrives. Make sure your winter chill-hour counter is enabled!',
  },
];

export const GROWTH_CURVE_SERIES = [
  { month: 'May', expectedMm: 14, actualMm: 15, stage: 'Pea Size Set' },
  { month: 'Jun', expectedMm: 28, actualMm: 29.5, stage: 'Rapid Sizing' },
  { month: 'Jul', expectedMm: 35, actualMm: 36.0, stage: 'Shell Hardening' },
  { month: 'Aug', expectedMm: 36, actualMm: 36.4, stage: 'Kernel Fill' },
  { month: 'Sep', expectedMm: 36.5, actualMm: 36.8, stage: 'Hull Split' },
  { month: 'Oct', expectedMm: 36.5, actualMm: 36.8, stage: 'Harvest Ready' },
];

export interface ShopProduct {
  id: string;
  sku: string;
  name: string;
  category: 'sensor' | 'switch' | 'kit';
  priceUsd: number;
  description: string;
  inStock: boolean;
  iconName: string;
  imageUrl?: string | null;
}

export const INITIAL_SHOP_PRODUCTS: ShopProduct[] = [
  {
    id: 'prod-1',
    sku: 'WIQ-SOIL-30',
    name: 'Deep Root Soil Moisture & Temp Probe',
    category: 'sensor',
    priceUsd: 49,
    description:
      'Wireless 30cm root-zone moisture & soil temperature sensor for automated watering countdowns.',
    inStock: true,
    iconName: 'water',
  },
  {
    id: 'prod-2',
    sku: 'WIQ-VALVE-01',
    name: 'Smart Orchard Irrigation Valve Switch',
    category: 'switch',
    priceUsd: 64,
    description:
      'Remote-controlled solar/DC water valve switch that triggers drip irrigation based on soil thresholds.',
    inStock: true,
    iconName: 'toggle',
  },
  {
    id: 'prod-3',
    sku: 'WIQ-CLIMATE-PRO',
    name: 'Orchard Weather, Frost & UV Station',
    category: 'sensor',
    priceUsd: 89,
    description:
      'Tracks air temperature, winter chill hours, sunlight intensity, and early frost alerts.',
    inStock: true,
    iconName: 'partly-sunny',
  },
  {
    id: 'prod-4',
    sku: 'WIQ-KIT-START',
    name: 'Complete Walnut Orchard Starter Kit',
    category: 'kit',
    priceUsd: 179,
    description:
      'Includes 1x Soil Moisture Probe, 1x Smart Irrigation Switch, 1x Climate Station & Outdoor Hub.',
    inStock: true,
    iconName: 'hardware-chip',
  },
];
