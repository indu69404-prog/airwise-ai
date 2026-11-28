/**
 * AirWise AI - AQI Standards & Helper Utilities
 * Provides official color maps, category names, health guidance,
 * and WHO benchmark comparisons for:
 * 1. Indian National Air Quality Index (CPCB NAQI - 0 to 500)
 * 2. United States EPA AQI (0 to 500)
 * 3. European Common Air Quality Index (CAQI - 0 to 100+)
 */

// Official Indian CPCB NAQI Categories
export const INDIAN_NAQI_LEVELS = {
  GOOD: {
    min: 0,
    max: 50,
    label: 'Good',
    color: '#059669', // Emerald
    bgColor: 'bg-emerald-50',
    textColor: 'text-emerald-800',
    borderColor: 'border-emerald-200',
    description: 'Minimal impact on health. Clean ambient air quality.',
    action: 'Ideal for all outdoor activities, workouts, and room aeration.'
  },
  SATISFACTORY: {
    min: 51,
    max: 100,
    label: 'Satisfactory',
    color: '#0d9488', // Teal
    bgColor: 'bg-teal-50',
    textColor: 'text-teal-800',
    borderColor: 'border-teal-200',
    description: 'Minor breathing discomfort to sensitive individuals.',
    action: 'Safe for normal activities; sensitive individuals monitor exertion.'
  },
  MODERATE: {
    min: 101,
    max: 200,
    label: 'Moderate',
    color: '#d97706', // Amber/Yellow
    bgColor: 'bg-amber-50',
    textColor: 'text-amber-800',
    borderColor: 'border-amber-200',
    description: 'Breathing discomfort to people with asthma, heart and lung diseases.',
    action: 'Asthmatics reduce prolonged outdoor heavy physical exertion.'
  },
  POOR: {
    min: 201,
    max: 300,
    label: 'Poor',
    color: '#ea580c', // Orange-Red
    bgColor: 'bg-orange-50',
    textColor: 'text-orange-900',
    borderColor: 'border-orange-200',
    description: 'Breathing discomfort to most people on prolonged exposure.',
    action: 'Wear N95 masks outdoors; avoid morning and evening traffic jogs.'
  },
  VERY_POOR: {
    min: 301,
    max: 400,
    label: 'Very Poor',
    color: '#dc2626', // Red
    bgColor: 'bg-red-50',
    textColor: 'text-red-900',
    borderColor: 'border-red-200',
    description: 'Respiratory illness to the people on prolonged exposure.',
    action: 'Keep windows sealed; run True HEPA purifiers indoors continuously.'
  },
  SEVERE: {
    min: 401,
    max: 500,
    label: 'Severe',
    color: '#881337', // Deep Maroon
    bgColor: 'bg-rose-50',
    textColor: 'text-rose-950',
    borderColor: 'border-rose-300',
    description: 'Affects healthy people and seriously impacts those with existing diseases.',
    action: 'Emergency public health condition. Avoid all outdoor physical activity.'
  }
};

// United States EPA Standards
export const US_AQI_LEVELS = {
  GOOD: {
    min: 0,
    max: 50,
    label: 'Good',
    color: '#059669',
    bgColor: 'bg-emerald-50',
    textColor: 'text-emerald-800',
    borderColor: 'border-emerald-200',
    description: 'Air quality is satisfactory, and air pollution poses little or no risk.',
    action: 'Ideal conditions for all outdoor activities.'
  },
  MODERATE: {
    min: 51,
    max: 100,
    label: 'Moderate',
    color: '#0d9488',
    bgColor: 'bg-teal-50',
    textColor: 'text-teal-800',
    borderColor: 'border-teal-200',
    description: 'Air quality is acceptable; unusually sensitive people may experience minor irritation.',
    action: 'Sensitive people consider reducing prolonged exertion.'
  },
  UNHEALTHY_SENSITIVE: {
    min: 101,
    max: 150,
    label: 'Unhealthy for Sensitive Groups',
    color: '#d97706',
    bgColor: 'bg-amber-50',
    textColor: 'text-amber-900',
    borderColor: 'border-amber-200',
    description: 'Members of sensitive groups may experience health effects.',
    action: 'Asthmatics and elderly reduce heavy outdoor exertion.'
  },
  UNHEALTHY: {
    min: 151,
    max: 200,
    label: 'Unhealthy',
    color: '#dc2626',
    bgColor: 'bg-red-50',
    textColor: 'text-red-900',
    borderColor: 'border-red-200',
    description: 'Everyone may begin to experience health effects.',
    action: 'Avoid prolonged outdoor exertion; wear particulate filtration masks.'
  },
  VERY_UNHEALTHY: {
    min: 201,
    max: 300,
    label: 'Very Unhealthy',
    color: '#7c3aed',
    bgColor: 'bg-purple-50',
    textColor: 'text-purple-900',
    borderColor: 'border-purple-200',
    description: 'Health alert: The risk of health effects is significantly increased for everyone.',
    action: 'Avoid outdoor exercise; operate high-efficiency air purifiers.'
  },
  HAZARDOUS: {
    min: 301,
    max: 500,
    label: 'Hazardous',
    color: '#881337',
    bgColor: 'bg-rose-50',
    textColor: 'text-rose-950',
    borderColor: 'border-rose-300',
    description: 'Health warning of emergency conditions: Serious effects for the entire population.',
    action: 'Stay indoors with closed doors and continuous HEPA filtration.'
  }
};

// European Environment Agency (EEA) Air Quality Standards
// Open-Meteo european_aqi provides index aligned with the European Environment Agency (EEA)
export const EU_AQI_LEVELS = {
  VERY_GOOD: {
    min: 0,
    max: 25,
    label: 'Very Good',
    color: '#059669',
    bgColor: 'bg-emerald-50',
    textColor: 'text-emerald-800',
    borderColor: 'border-emerald-200',
    description: 'Air pollution levels are very low according to European Environment Agency standards.',
    action: 'Enjoy outdoor sports and recreational activities.'
  },
  GOOD: {
    min: 26,
    max: 50,
    label: 'Good',
    color: '#0d9488',
    bgColor: 'bg-teal-50',
    textColor: 'text-teal-800',
    borderColor: 'border-teal-200',
    description: 'Air quality is good and safe for normal activities.',
    action: 'Normal outdoor activities recommended.'
  },
  MEDIUM: {
    min: 51,
    max: 75,
    label: 'Medium',
    color: '#d97706',
    bgColor: 'bg-amber-50',
    textColor: 'text-amber-900',
    borderColor: 'border-amber-200',
    description: 'Moderate pollution present according to EEA benchmarks.',
    action: 'Sensitive groups monitor respiratory comfort.'
  },
  POOR: {
    min: 76,
    max: 100,
    label: 'Poor',
    color: '#ea580c',
    bgColor: 'bg-orange-50',
    textColor: 'text-orange-900',
    borderColor: 'border-orange-200',
    description: 'Noticeable air pollution affecting respiratory comfort.',
    action: 'Reduce prolonged intense aerobic exercise.'
  },
  VERY_POOR: {
    min: 101,
    max: 200,
    label: 'Very Poor',
    color: '#dc2626',
    bgColor: 'bg-red-50',
    textColor: 'text-red-900',
    borderColor: 'border-red-200',
    description: 'High air pollution concentrations exceeding EEA health alert levels.',
    action: 'Stay indoors and minimize outdoor exposure.'
  }
};

export function getIndianNAQIInfo(value) {
  if (value === null || value === undefined) return { label: 'Unavailable', color: '#94a3b8', bgColor: 'bg-slate-100', textColor: 'text-slate-600', description: 'Data unavailable.' };
  if (value <= 50) return INDIAN_NAQI_LEVELS.GOOD;
  if (value <= 100) return INDIAN_NAQI_LEVELS.SATISFACTORY;
  if (value <= 200) return INDIAN_NAQI_LEVELS.MODERATE;
  if (value <= 300) return INDIAN_NAQI_LEVELS.POOR;
  if (value <= 400) return INDIAN_NAQI_LEVELS.VERY_POOR;
  return INDIAN_NAQI_LEVELS.SEVERE;
}

export function getUSAQIInfo(value) {
  if (value === null || value === undefined) return { label: 'Unavailable', color: '#94a3b8', bgColor: 'bg-slate-100', textColor: 'text-slate-600', description: 'Data unavailable.' };
  if (value <= 50) return US_AQI_LEVELS.GOOD;
  if (value <= 100) return US_AQI_LEVELS.MODERATE;
  if (value <= 150) return US_AQI_LEVELS.UNHEALTHY_SENSITIVE;
  if (value <= 200) return US_AQI_LEVELS.UNHEALTHY;
  if (value <= 300) return US_AQI_LEVELS.VERY_UNHEALTHY;
  return US_AQI_LEVELS.HAZARDOUS;
}

export function getEUAQIInfo(value) {
  if (value === null || value === undefined) return { label: 'Unavailable', color: '#94a3b8', bgColor: 'bg-slate-100', textColor: 'text-slate-600', description: 'Data unavailable.' };
  if (value <= 25) return EU_AQI_LEVELS.VERY_GOOD;
  if (value <= 50) return EU_AQI_LEVELS.GOOD;
  if (value <= 75) return EU_AQI_LEVELS.MEDIUM;
  if (value <= 100) return EU_AQI_LEVELS.POOR;
  return EU_AQI_LEVELS.VERY_POOR;
}

export function getAQIInfoByStandard(value, standard = 'IN') {
  if (standard === 'IN') return getIndianNAQIInfo(value);
  if (standard === 'EU') return getEUAQIInfo(value);
  return getUSAQIInfo(value);
}

/**
 * Single source of truth for resolving active AQI metrics across all standards.
 * Solves standard mismatches, mislabeled EU scales, and inconsistent health cuts.
 */
export function resolveActiveAQI(liveData, aqiStandard = 'IN') {
  let standardObj = liveData?.standards?.indian_naqi;
  let standardKey = 'indian_naqi';
  let standardLabel = 'Indian NAQI (CPCB)';
  let maxScale = 500;

  if (aqiStandard === 'US') {
    standardObj = liveData?.standards?.us_aqi;
    standardKey = 'us_aqi';
    standardLabel = 'US EPA AQI';
    maxScale = 500;
  } else if (aqiStandard === 'EU') {
    standardObj = liveData?.standards?.european_aqi;
    standardKey = 'european_aqi';
    standardLabel = 'European AQI (EEA)';
    maxScale = 100;
  }

  const value = typeof standardObj?.value === 'number' ? standardObj.value : null;
  const info = getAQIInfoByStandard(value, aqiStandard);
  const category = standardObj?.category || (value !== null ? info.label : 'Standby');
  const prominent = liveData?.standards?.indian_naqi?.prominent_pollutant || 'PM2.5';

  // Normalized severity level across all standards:
  // 0: Safe/Good, 1: Satisfactory/Moderate, 2: Moderate/Caution, 3: Unhealthy/Poor, 4: Very Unhealthy/Very Poor, 5: Severe/Hazardous
  let severity = 0;
  if (value === null) {
    severity = -1;
  } else if (aqiStandard === 'EU') {
    if (value <= 25) severity = 0;
    else if (value <= 50) severity = 1;
    else if (value <= 75) severity = 2;
    else if (value <= 100) severity = 3;
    else severity = 4; // >100 is Very Poor in EEA
  } else if (aqiStandard === 'US') {
    if (value <= 50) severity = 0;
    else if (value <= 100) severity = 1;
    else if (value <= 150) severity = 2;
    else if (value <= 200) severity = 3;
    else if (value <= 300) severity = 4;
    else severity = 5;
  } else {
    // Indian NAQI
    if (value <= 50) severity = 0;
    else if (value <= 100) severity = 1;
    else if (value <= 200) severity = 2;
    else if (value <= 300) severity = 3;
    else if (value <= 400) severity = 4;
    else severity = 5;
  }

  return {
    value,
    category,
    standardKey,
    standardLabel,
    maxScale,
    prominent,
    info,
    color: info.color || '#94a3b8',
    bgColor: info.bgColor || 'bg-slate-100',
    textColor: info.textColor || 'text-slate-700',
    severity,
    isHealthy: severity >= 0 && severity <= 1,
    isCaution: severity === 2,
    isUnhealthy: severity >= 3
  };
}

// Default export backward compatibility
export const getAQIInfo = getUSAQIInfo;

export const POLLUTANT_DEFINITIONS = {
  pm2_5: {
    name: 'Fine Particles',
    formula: 'PM2.5',
    unit: 'µg/m³',
    whoGuideline: 15.0, // 24h mean
    whoAnnual: 5.0,
    description: 'Microscopic particles ≤ 2.5 micrometers that penetrate deep into lung alveoli and bloodstream.',
    sources: 'Vehicular exhaust, biomass burning, coal power generation, brick kilns, dust.'
  },
  pm10: {
    name: 'Coarse Particles',
    formula: 'PM10',
    unit: 'µg/m³',
    whoGuideline: 45.0, // 24h mean
    whoAnnual: 15.0,
    description: 'Inhalable particles ≤ 10 micrometers affecting upper airways and respiratory passages.',
    sources: 'Road resuspension, construction activity, industrial handling, seasonal dust storms.'
  },
  o3: {
    name: 'Ground-level Ozone',
    formula: 'O3',
    unit: 'µg/m³',
    whoGuideline: 100.0, // 8h mean
    description: 'Secondary pollutant formed when sunlight triggers chemical reactions between NOx and VOCs.',
    sources: 'Motor vehicle exhaust and volatile solvent emissions reacting in warm sunshine.'
  },
  no2: {
    name: 'Nitrogen Dioxide',
    formula: 'NO2',
    unit: 'µg/m³',
    whoGuideline: 25.0, // 24h mean
    description: 'Pungent gas causing inflammation of the airways and aggravating asthma attacks.',
    sources: 'High-temperature diesel combustion, thermal power plants, industrial boilers.'
  },
  so2: {
    name: 'Sulphur Dioxide',
    formula: 'SO2',
    unit: 'µg/m³',
    whoGuideline: 40.0, // 24h mean
    description: 'Colorless pungent gas causing acute bronchoconstriction in asthmatics.',
    sources: 'Combustion of sulphur-containing fossil fuels, petroleum refining, metal smelting.'
  },
  co: {
    name: 'Carbon Monoxide',
    formula: 'CO',
    unit: 'mg/m³',
    whoGuideline: 4.0, // 24h mean
    description: 'Odourless gas binding with haemoglobin, reducing oxygen delivery to vital body organs.',
    sources: 'Incomplete combustion in motor vehicles, unvented biomass heating and cooking.'
  }
};
