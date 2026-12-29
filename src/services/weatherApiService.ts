import { Platform } from 'react-native';
import {
  SensorFourteenDayWarning,
  TuyaSensorNode,
} from '../data/walnutLifecycle';

export type WeatherProviderMode = 'auto_nokey' | 'met_norway_ccby4';

const WEATHER_FETCH_TIMEOUT_MS = 7500;

async function fetchWithTimeout(
  url: string,
  init?: RequestInit,
  timeoutMs: number = WEATHER_FETCH_TIMEOUT_MS
): Promise<Response> {
  const controller =
    typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    return await fetch(url, {
      ...init,
      signal: controller?.signal,
    });
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export interface OrchardLiveWeatherSnapshot {
  providerLabel: string;
  licenseNote: string;
  locationLabel: string;
  latitude: number;
  longitude: number;
  fetchedAtMs: number;
  airTempC: number;
  soilTempC: number;
  soilMoisturePct: number;
  relativeHumidityPct: number;
  pressureHpa: number;
  sunlightKlux: number;
  uvIndex: number;
  weeklyChillHours: number;
  // 14-Day Forecast Aggregates
  forecastDaysCount: number;
  minTemp14dC: number;
  maxTemp14dC: number;
  frostDays14d: number;
  heatwaveDays14d: number;
  totalRain14dMm: number;
  maxDailyRain14dMm: number;
  rainDays14d: number;
  maxUv14d: number;
  totalEt014dMm: number;
  fourteenDaySummary: string;
  conditionSummary: string;
}

export async function geocodeOrchardLocation(query: string): Promise<{
  latitude: number;
  longitude: number;
  resolvedName: string;
} | null> {
  const clean = query.split('•')[0]?.trim() || query.trim();
  if (clean.length < 2) return null;
  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(clean)}&count=1&language=en&format=json`;
    const res = await fetchWithTimeout(url);
    if (!res.ok) return null;
    const json = (await res.json()) as {
      results?: Array<{
        latitude: number;
        longitude: number;
        name: string;
        country?: string;
        admin1?: string;
      }>;
    };
    const first = json.results?.[0];
    if (!first) return null;
    const parts = [first.name, first.admin1, first.country].filter(Boolean);
    return {
      latitude: first.latitude,
      longitude: first.longitude,
      resolvedName: parts.join(', '),
    };
  } catch {
    return null;
  }
}

async function fetchFromOpenMeteo14d(
  latitude: number,
  longitude: number,
  locationLabel: string
): Promise<OrchardLiveWeatherSnapshot> {
  const params = new URLSearchParams({
    latitude: latitude.toFixed(4),
    longitude: longitude.toFixed(4),
    current:
      'temperature_2m,relative_humidity_2m,surface_pressure,shortwave_radiation,uv_index,soil_temperature_18cm,soil_moisture_9_to_27cm',
    daily:
      'temperature_2m_max,temperature_2m_min,precipitation_sum,uv_index_max,et0_fao_evapotranspiration',
    hourly: 'temperature_2m',
    forecast_days: '14',
    past_days: '3',
    timezone: 'auto',
  });

  const url = `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
  const res = await fetchWithTimeout(url);
  if (!res.ok) {
    throw new Error(`Open-Meteo HTTP ${res.status}`);
  }
  const data = (await res.json()) as {
    current?: {
      temperature_2m?: number;
      relative_humidity_2m?: number;
      surface_pressure?: number;
      shortwave_radiation?: number;
      uv_index?: number;
      soil_temperature_18cm?: number;
      soil_moisture_9_to_27cm?: number;
    };
    daily?: {
      temperature_2m_max?: number[];
      temperature_2m_min?: number[];
      precipitation_sum?: number[];
      uv_index_max?: number[];
      et0_fao_evapotranspiration?: number[];
    };
    hourly?: {
      temperature_2m?: number[];
    };
  };

  const c = data.current ?? {};
  const airTempC = Number((c.temperature_2m ?? 14.2).toFixed(1));
  const soilTempC = Number((c.soil_temperature_18cm ?? Math.max(4, airTempC - 2.4)).toFixed(1));
  // Open-Meteo volumetric water content m³/m³ (typically 0.10 to 0.45) scaled to 0–100% available root moisture index
  const vwc = c.soil_moisture_9_to_27cm ?? 0.28;
  const soilMoisturePct = Math.min(98, Math.max(15, Math.round((vwc / 0.42) * 100)));
  const relativeHumidityPct = Math.round(c.relative_humidity_2m ?? 65);
  const pressureHpa = Math.round(c.surface_pressure ?? 1016);
  const shortwaveWm2 = c.shortwave_radiation ?? 420;
  // Approximate visible lux conversion from W/m² (~0.12 klux per W/m²)
  const sunlightKlux = Number((shortwaveWm2 * 0.12).toFixed(1));
  const uvIndex = Number((c.uv_index ?? 3.5).toFixed(1));

  const dMinAll = data.daily?.temperature_2m_min ?? [airTempC - 4];
  const dMaxAll = data.daily?.temperature_2m_max ?? [airTempC + 5];
  const dRainAll = data.daily?.precipitation_sum ?? [0];
  const dUvAll = data.daily?.uv_index_max ?? [uvIndex];
  const dEt0All = data.daily?.et0_fao_evapotranspiration ?? [2.5];

  // Skip first 3 past days if past_days=3 is included
  const offset = dMinAll.length >= 14 ? dMinAll.length - 14 : 0;
  const mins14 = dMinAll.slice(offset);
  const maxs14 = dMaxAll.slice(offset);
  const rains14 = dRainAll.slice(offset);
  const uvs14 = dUvAll.slice(offset);
  const et0s14 = dEt0All.slice(offset);

  const minTemp14dC = Number(Math.min(...mins14).toFixed(1));
  const maxTemp14dC = Number(Math.max(...maxs14).toFixed(1));
  const frostDays14d = mins14.filter((t) => t <= 0.5).length;
  const heatwaveDays14d = maxs14.filter((t) => t >= 35).length;
  const totalRain14dMm = Number(
    rains14.reduce((sum, v) => sum + (v || 0), 0).toFixed(1)
  );
  const maxDailyRain14dMm = Number(Math.max(0, ...rains14).toFixed(1));
  const rainDays14d = rains14.filter((r) => r >= 2).length;
  const maxUv14d = Number(Math.max(0, ...uvs14).toFixed(1));
  const totalEt014dMm = Number(
    et0s14.reduce((sum, v) => sum + (v || 0), 0).toFixed(1)
  );

  const hourlyTemps = data.hourly?.temperature_2m ?? [];
  const chillHrsSample = hourlyTemps.filter((t) => t >= 0 && t <= 7.2).length;

  const summaryParts = [
    frostDays14d > 0 ? `${frostDays14d} frost night(s) (min ${minTemp14dC}°C)` : `Min ${minTemp14dC}°C`,
    `${totalRain14dMm} mm rain across ${rainDays14d} day(s)`,
    `Peak ${maxTemp14dC}°C`,
  ];

  return {
    providerLabel: 'Open-Meteo 14-Day Ag-Weather (No Login / No Key)',
    licenseNote:
      'Public no-key API (CC BY 4.0 non-commercial; use MET Norway CC BY 4.0 or paid WeatherAPI/Open-Meteo key for commercial scale).',
    locationLabel,
    latitude,
    longitude,
    fetchedAtMs: Date.now(),
    airTempC,
    soilTempC,
    soilMoisturePct,
    relativeHumidityPct,
    pressureHpa,
    sunlightKlux,
    uvIndex,
    weeklyChillHours: Math.max(0, Math.round(chillHrsSample * 0.45)),
    forecastDaysCount: mins14.length,
    minTemp14dC,
    maxTemp14dC,
    frostDays14d,
    heatwaveDays14d,
    totalRain14dMm,
    maxDailyRain14dMm,
    rainDays14d,
    maxUv14d,
    totalEt014dMm,
    fourteenDaySummary: `14-Day Outlook: ${summaryParts.join(' • ')}`,
    conditionSummary: `${airTempC}°C • ${relativeHumidityPct}% RH • ${pressureHpa} hPa`,
  };
}

async function fetchFromMetNorwayCommercial(
  latitude: number,
  longitude: number,
  locationLabel: string
): Promise<OrchardLiveWeatherSnapshot> {
  const url = `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${latitude.toFixed(4)}&lon=${longitude.toFixed(4)}`;
  const headers: Record<string, string> =
    Platform.OS === 'web'
      ? { Accept: 'application/json' }
      : {
          Accept: 'application/json',
          'User-Agent': 'WalnutIQOrchardApp/1.0 contact@walnutiq.app',
        };
  const res = await fetchWithTimeout(url, { headers });
  if (!res.ok) {
    throw new Error(`MET Norway HTTP ${res.status}`);
  }
  const data = (await res.json()) as {
    properties?: {
      timeseries?: Array<{
        time: string;
        data?: {
          instant?: {
            details?: {
              air_temperature?: number;
              relative_humidity?: number;
              air_pressure_at_sea_level?: number;
              ultraviolet_index_clear_sky?: number;
            };
          };
          next_6_hours?: {
            details?: {
              precipitation_amount?: number;
            };
          };
        };
      }>;
    };
  };

  const series = data.properties?.timeseries ?? [];
  const first = series[0]?.data?.instant?.details ?? {};
  const airTempC = Number((first.air_temperature ?? 13.5).toFixed(1));
  const soilTempC = Number(Math.max(3, airTempC - 2.3).toFixed(1));
  const relativeHumidityPct = Math.round(first.relative_humidity ?? 64);
  const pressureHpa = Math.round(first.air_pressure_at_sea_level ?? 1016);
  const uvIndex = Number((first.ultraviolet_index_clear_sky ?? 3.0).toFixed(1));
  const sunlightKlux = Number(Math.max(8, uvIndex * 11.5).toFixed(1));

  const temps = series
    .map((s) => s.data?.instant?.details?.air_temperature)
    .filter((v): v is number => typeof v === 'number');
  const rains = series
    .map((s) => s.data?.next_6_hours?.details?.precipitation_amount ?? 0);
  const uvs = series
    .map((s) => s.data?.instant?.details?.ultraviolet_index_clear_sky ?? uvIndex);

  const minTemp14dC = Number(
    (temps.length > 0 ? Math.min(...temps) : airTempC - 3).toFixed(1)
  );
  const maxTemp14dC = Number(
    (temps.length > 0 ? Math.max(...temps) : airTempC + 5).toFixed(1)
  );
  const frostDays14d = Math.min(
    10,
    Math.ceil(temps.filter((t) => t <= 0.5).length / 4)
  );
  const heatwaveDays14d = Math.ceil(temps.filter((t) => t >= 35).length / 4);
  const totalRain14dMm = Number(
    rains.reduce((sum, r) => sum + r, 0).toFixed(1)
  );
  const maxDailyRain14dMm = Number((Math.max(0, ...rains) * 2).toFixed(1));
  const rainDays14d = Math.min(10, Math.ceil(rains.filter((r) => r >= 1).length / 2));
  const maxUv14d = Number(Math.max(uvIndex, ...uvs).toFixed(1));
  const soilMoisturePct = Math.min(
    90,
    Math.max(38, Math.round(52 + totalRain14dMm * 0.4))
  );
  const chillCount = temps.filter((t) => t >= 0 && t <= 7.2).length;

  return {
    providerLabel: 'MET Norway Locationforecast 2.0 (Commercial Ready • CC BY 4.0)',
    licenseNote:
      'Free for commercial & non-commercial apps with NO login and NO API key (CC BY 4.0 MET Norway). Covers 9–10 days.',
    locationLabel,
    latitude,
    longitude,
    fetchedAtMs: Date.now(),
    airTempC,
    soilTempC,
    soilMoisturePct,
    relativeHumidityPct,
    pressureHpa,
    sunlightKlux,
    uvIndex,
    weeklyChillHours: chillCount * 2,
    forecastDaysCount: 10,
    minTemp14dC,
    maxTemp14dC,
    frostDays14d,
    heatwaveDays14d,
    totalRain14dMm,
    maxDailyRain14dMm,
    rainDays14d,
    maxUv14d,
    totalEt014dMm: 28,
    fourteenDaySummary: `9–10 Day Outlook: Min ${minTemp14dC}°C • Max ${maxTemp14dC}°C • ${totalRain14dMm} mm rain`,
    conditionSummary: `${airTempC}°C • ${relativeHumidityPct}% RH • ${pressureHpa} hPa`,
  };
}

async function fetchFromOptionalWeatherApiKey(
  latitude: number,
  longitude: number,
  locationLabel: string,
  apiKey: string
): Promise<OrchardLiveWeatherSnapshot> {
  const url = `https://api.weatherapi.com/v1/forecast.json?key=${encodeURIComponent(apiKey)}&q=${latitude.toFixed(4)},${longitude.toFixed(4)}&days=14&aqi=no&alerts=yes`;
  const res = await fetchWithTimeout(url);
  if (!res.ok) throw new Error(`WeatherAPI HTTP ${res.status}`);
  const data = (await res.json()) as {
    current?: {
      temp_c?: number;
      humidity?: number;
      pressure_mb?: number;
      uv?: number;
    };
    forecast?: {
      forecastday?: Array<{
        day?: {
          mintemp_c?: number;
          maxtemp_c?: number;
          totalprecip_mm?: number;
          uv?: number;
        };
      }>;
    };
  };
  const c = data.current ?? {};
  const days = data.forecast?.forecastday ?? [];
  const mins = days.map((d) => d.day?.mintemp_c ?? 8);
  const maxs = days.map((d) => d.day?.maxtemp_c ?? 18);
  const rains = days.map((d) => d.day?.totalprecip_mm ?? 0);
  const uvs = days.map((d) => d.day?.uv ?? 3);

  const airTempC = Number((c.temp_c ?? 14).toFixed(1));
  const relativeHumidityPct = Math.round(c.humidity ?? 64);
  const pressureHpa = Math.round(c.pressure_mb ?? 1016);
  const uvIndex = Number((c.uv ?? 3.5).toFixed(1));
  const totalRain14dMm = Number(rains.reduce((s, r) => s + r, 0).toFixed(1));
  const minTemp14dC = Number((mins.length ? Math.min(...mins) : airTempC - 4).toFixed(1));
  const maxTemp14dC = Number((maxs.length ? Math.max(...maxs) : airTempC + 5).toFixed(1));

  return {
    providerLabel: 'WeatherAPI.com 14-Day Forecast',
    licenseNote: 'Using configured EXPO_PUBLIC_WEATHERAPI_KEY (14-day forecast + alerts).',
    locationLabel,
    latitude,
    longitude,
    fetchedAtMs: Date.now(),
    airTempC,
    soilTempC: Number(Math.max(3, airTempC - 2.2).toFixed(1)),
    soilMoisturePct: Math.min(88, Math.max(40, Math.round(54 + totalRain14dMm * 0.35))),
    relativeHumidityPct,
    pressureHpa,
    sunlightKlux: Number(Math.max(10, uvIndex * 11.5).toFixed(1)),
    uvIndex,
    weeklyChillHours: mins.filter((t) => t <= 7.2).length * 8,
    forecastDaysCount: days.length || 14,
    minTemp14dC,
    maxTemp14dC,
    frostDays14d: mins.filter((t) => t <= 0.5).length,
    heatwaveDays14d: maxs.filter((t) => t >= 35).length,
    totalRain14dMm,
    maxDailyRain14dMm: Number(Math.max(0, ...rains).toFixed(1)),
    rainDays14d: rains.filter((r) => r >= 2).length,
    maxUv14d: Number(Math.max(uvIndex, ...uvs).toFixed(1)),
    totalEt014dMm: 32,
    fourteenDaySummary: `14-Day Outlook: Min ${minTemp14dC}°C • Max ${maxTemp14dC}°C • ${totalRain14dMm} mm rain`,
    conditionSummary: `${airTempC}°C • ${relativeHumidityPct}% RH • ${pressureHpa} hPa`,
  };
}

export async function fetchLiveOrchardWeather(params: {
  latitude: number;
  longitude: number;
  locationName?: string;
  preferredProvider?: WeatherProviderMode;
}): Promise<OrchardLiveWeatherSnapshot> {
  const label =
    params.locationName?.trim() ||
    `${params.latitude.toFixed(2)}°, ${params.longitude.toFixed(2)}°`;
  const weatherApiKey = process.env.EXPO_PUBLIC_WEATHERAPI_KEY?.trim();

  if (weatherApiKey) {
    try {
      return await fetchFromOptionalWeatherApiKey(
        params.latitude,
        params.longitude,
        label,
        weatherApiKey
      );
    } catch {
      // Fall through cleanly to public no-key endpoints
    }
  }

  if (params.preferredProvider === 'met_norway_ccby4') {
    try {
      return await fetchFromMetNorwayCommercial(
        params.latitude,
        params.longitude,
        label
      );
    } catch {
      return await fetchFromOpenMeteo14d(
        params.latitude,
        params.longitude,
        label
      );
    }
  }

  try {
    return await fetchFromOpenMeteo14d(
      params.latitude,
      params.longitude,
      label
    );
  } catch {
    return await fetchFromMetNorwayCommercial(
      params.latitude,
      params.longitude,
      label
    );
  }
}

function build14DayWarningsForSensor(
  metricKey: TuyaSensorNode['metricKey'],
  w: OrchardLiveWeatherSnapshot
): SensorFourteenDayWarning {
  if (metricKey === 'moisture') {
    const netRainDeficit = Number((w.totalEt014dMm - w.totalRain14dMm).toFixed(0));
    if (w.totalRain14dMm >= 65 || w.maxDailyRain14dMm >= 25) {
      return {
        level: 'danger',
        headline: `${w.forecastDaysCount}-Day Heavy Rain Risk (${w.totalRain14dMm} mm)`,
        growerAction:
          'Turn off orchard drip now and clear row drainage channels so roots do not sit waterlogged (Phytophthora risk).',
      };
    }
    if (w.totalRain14dMm >= 25) {
      return {
        level: 'watch',
        headline: `${w.forecastDaysCount}-Day Forecast: ${w.totalRain14dMm} mm Rain Incoming`,
        growerAction:
          'Delay scheduled drip irrigation and let incoming natural rainfall recharge the 30–60 cm root zone.',
      };
    }
    if (netRainDeficit >= 25 && w.soilMoisturePct < 58) {
      return {
        level: 'watch',
        headline: `${w.forecastDaysCount}-Day Dry Spell (${w.totalRain14dMm} mm rain)`,
        growerAction:
          'Schedule a deep 30–90 cm root soak within 3–4 days and refresh drip-line compost mulch.',
      };
    }
    return {
      level: 'good',
      headline: `${w.forecastDaysCount}-Day Moisture Balanced (${w.totalRain14dMm} mm rain)`,
      growerAction:
        'Incoming rain and root drainage match walnut dormancy/growth needs.',
    };
  }

  if (metricKey === 'temperature') {
    if (w.minTemp14dC <= 0 || w.frostDays14d >= 1) {
      return {
        level: 'danger',
        headline: `${w.forecastDaysCount}-Day Frost Alert (Min ${w.minTemp14dC}°C • ${w.frostDays14d} night(s))`,
        growerAction:
          'Apply 50/50 whitewash on exposed southwest trunks, halt winter pruning 48h before freeze, and prepare frost water/wind.',
      };
    }
    if (w.maxTemp14dC >= 35 || w.heatwaveDays14d >= 1) {
      return {
        level: 'danger',
        headline: `${w.forecastDaysCount}-Day Heatwave Alert (Peak ${w.maxTemp14dC}°C)`,
        growerAction:
          'Ensure deep root hydration before heatwave and apply kaolin clay reflectant to prevent kernel sunburn.',
      };
    }
    if (w.minTemp14dC <= 2.5) {
      return {
        level: 'watch',
        headline: `${w.forecastDaysCount}-Day Cold Snap Near Zero (Min ${w.minTemp14dC}°C)`,
        growerAction:
          'Strong chill accumulation ahead — monitor low orchard pockets for radiation frost.',
      };
    }
    return {
      level: 'good',
      headline: `${w.forecastDaysCount}-Day Temps Safe (${w.minTemp14dC}°C to ${w.maxTemp14dC}°C)`,
      growerAction:
        'Steady chill & diurnal range with no freeze or heat-scorch spikes predicted.',
    };
  }

  if (metricKey === 'sunlight') {
    if (w.maxUv14d >= 9) {
      return {
        level: 'danger',
        headline: `${w.forecastDaysCount}-Day Extreme UV Risk (Peak UV ${w.maxUv14d})`,
        growerAction:
          'High UV + clear sky risk: whitewash exposed limbs and protect walnut hulls from solar scorch.',
      };
    }
    if (w.maxUv14d >= 7 || w.rainDays14d >= 6) {
      return {
        level: 'watch',
        headline: `${w.forecastDaysCount}-Day Light Watch (Peak UV ${w.maxUv14d} • ${w.rainDays14d} cloudy/wet days)`,
        growerAction:
          'Plan orchard sprays or pruning for the brightest mid-day dry windows.',
      };
    }
    return {
      level: 'good',
      headline: `${w.forecastDaysCount}-Day Clear Light Window (Max UV ${w.maxUv14d})`,
      growerAction:
        'Optimal sunlight conditions for canopy photosynthesis and orchard floor fieldwork.',
    };
  }

  // weather & RH
  if (w.rainDays14d >= 5) {
    return {
      level: 'danger',
      headline: `${w.forecastDaysCount}-Day Blight / Wet Canopy Warning (${w.rainDays14d} rain days)`,
      growerAction:
        'High Walnut Blight & mold risk: finish fallen leaf/hull cleanup before rain and postpone open pruning cuts.',
    };
  }
  if (w.rainDays14d >= 2 || w.relativeHumidityPct >= 70) {
    return {
      level: 'watch',
      headline: `${w.forecastDaysCount}-Day Damp Air Watch (${w.rainDays14d} rain days • ${w.totalRain14dMm} mm)`,
      growerAction:
        'Complete trunk whitewash and orchard sanitation on dry days ahead of approaching wet weather.',
    };
  }
  return {
    level: 'good',
    headline: `${w.forecastDaysCount}-Day Dry Airflow Forecast (${w.rainDays14d} wet day)`,
    growerAction:
      'Low fungal & blight pressure over the next 2 weeks — ideal window for orchard tasks.',
  };
}

export function applyLiveWeatherToSensors(
  baseSensors: TuyaSensorNode[],
  w: OrchardLiveWeatherSnapshot
): TuyaSensorNode[] {
  const sourceTag = `${w.locationLabel} • Live Public API`;
  return baseSensors.map((sensor) => {
    const forecastWarning = build14DayWarningsForSensor(sensor.metricKey, w);
    if (sensor.metricKey === 'moisture') {
      const status: TuyaSensorNode['statusLabel'] =
        w.soilMoisturePct < 45 || w.soilMoisturePct > 85
          ? 'Alert'
          : w.soilMoisturePct < 60 || w.soilMoisturePct > 75
            ? 'Watch'
            : 'Optimal';
      return {
        ...sensor,
        valueDisplay: `${w.soilMoisturePct}%`,
        numericValue: w.soilMoisturePct,
        subValueDisplay: `Soil ${w.soilTempC}°C • 18–27cm Depth`,
        statusLabel: status,
        deviceModel: sourceTag,
        fourteenDayForecast: forecastWarning,
      };
    }
    if (sensor.metricKey === 'temperature') {
      const status: TuyaSensorNode['statusLabel'] =
        w.airTempC < -2 || w.airTempC > 24
          ? 'Alert'
          : w.airTempC < 2 || w.airTempC > 17
            ? 'Watch'
            : 'Optimal';
      return {
        ...sensor,
        valueDisplay: `${w.airTempC}°C`,
        numericValue: w.airTempC,
        subValueDisplay: `Soil: ${w.soilTempC}°C • Chill ~${w.weeklyChillHours}h`,
        statusLabel: status,
        deviceModel: sourceTag,
        fourteenDayForecast: forecastWarning,
      };
    }
    if (sensor.metricKey === 'sunlight') {
      const status: TuyaSensorNode['statusLabel'] =
        w.uvIndex >= 9 || w.sunlightKlux < 18
          ? 'Alert'
          : w.uvIndex >= 7 || w.sunlightKlux < 32
            ? 'Watch'
            : 'Optimal';
      return {
        ...sensor,
        valueDisplay: `${w.sunlightKlux} klux`,
        numericValue: w.sunlightKlux,
        subValueDisplay: `UV Index ${w.uvIndex} • Solar Live`,
        statusLabel: status,
        deviceModel: sourceTag,
        fourteenDayForecast: forecastWarning,
      };
    }
    const status: TuyaSensorNode['statusLabel'] =
      w.relativeHumidityPct > 85 || w.relativeHumidityPct < 25
        ? 'Alert'
        : w.relativeHumidityPct >= 67 || w.relativeHumidityPct < 40
          ? 'Watch'
          : 'Optimal';
    return {
      ...sensor,
      valueDisplay: `${w.relativeHumidityPct}% RH`,
      numericValue: w.relativeHumidityPct,
      subValueDisplay: `${w.frostDays14d > 0 ? 'Frost Risk Ahead' : 'No Frost 14d'} • ${w.pressureHpa} hPa`,
      statusLabel: status,
      deviceModel: sourceTag,
      fourteenDayForecast: forecastWarning,
    };
  });
}
