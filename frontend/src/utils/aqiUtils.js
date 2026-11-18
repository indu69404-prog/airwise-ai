/**
 * AirWise AI - AQI Standards & Helper Utilities
 * Provides standard color maps, category names, health guidance,
 * and WHO benchmark comparisons for US AQI and European AQI.
 */

export const AQI_LEVELS = {
  GOOD: {
    min: 0,
    max: 50,
    label: 'Good',
    color: '#059669', // Emerald
    bgColor: 'bg-emerald-50',
    textColor: 'text-emerald-700',
    borderColor: 'border-emerald-200',
    gradient: 'from-emerald-500 to-teal-500',
    description: 'Air quality is satisfactory, and air pollution poses little or no risk.',
    action: 'Ideal conditions for all outdoor activities and natural home ventilation.'
  },
  MODERATE: {
    min: 51,
    max: 100,
    label: 'Moderate',
    color: '#0d9488', // Teal
    bgColor: 'bg-teal-50',
    textColor: 'text-teal-700',
    borderColor: 'border-teal-200',
    gradient: 'from-teal-500 to-cyan-500',
    description: 'Air quality is acceptable; however, sensitive individuals may experience mild symptoms.',
    action: 'Unusually sensitive individuals should consider reducing prolonged outdoor exertion.'
  },
  UNHEALTHY_SENSITIVE: {
    min: 101,
    max: 150,
    label: 'Unhealthy for Sensitive Groups',
    color: '#d97706', // Amber
    bgColor: 'bg-amber-50',
    textColor: 'text-amber-800',
    borderColor: 'border-amber-200',
    gradient: 'from-amber-500 to-orange-500',
    description: 'Members of sensitive groups may experience health effects. General public is less likely affected.',
    action: 'Asthmatics and elderly should wear masks during peak traffic; reduce heavy outdoor workouts.'
  },
  UNHEALTHY: {
    min: 151,
    max: 200,
    label: 'Unhealthy',
    color: '#dc2626', // Red
    bgColor: 'bg-red-50',
    textColor: 'text-red-700',
    borderColor: 'border-red-200',
    gradient: 'from-orange-500 to-red-500',
    description: 'Everyone may begin to experience health effects; members of sensitive groups may experience serious effects.',
    action: 'Keep windows closed; run HEPA air filtration indoors; wear N95/FFP2 masks outdoors.'
  },
  VERY_UNHEALTHY: {
    min: 201,
    max: 300,
    label: 'Very Unhealthy',
    color: '#7c3aed', // Purple
    bgColor: 'bg-purple-50',
    textColor: 'text-purple-700',
    borderColor: 'border-purple-200',
    gradient: 'from-red-500 to-purple-600',
    description: 'Health alert: The risk of health effects is significantly increased for everyone in the area.',
    action: 'Avoid all unnecessary outdoor exposure. Seal indoor spaces and operate purifiers at maximum.'
  },
  HAZARDOUS: {
    min: 301,
    max: 500,
    label: 'Hazardous',
    color: '#881337', // Deep Maroon
    bgColor: 'bg-rose-50',
    textColor: 'text-rose-900',
    borderColor: 'border-rose-300',
    gradient: 'from-purple-700 to-rose-900',
    description: 'Health warning of emergency conditions: Everyone is more likely to be severely affected.',
    action: 'Emergency public advisory. Remain indoors with continuous air purification.'
  }
};

export function getAQIInfo(value) {
  if (value <= 50) return AQI_LEVELS.GOOD;
  if (value <= 100) return AQI_LEVELS.MODERATE;
  if (value <= 150) return AQI_LEVELS.UNHEALTHY_SENSITIVE;
  if (value <= 200) return AQI_LEVELS.UNHEALTHY;
  if (value <= 300) return AQI_LEVELS.VERY_UNHEALTHY;
  return AQI_LEVELS.HAZARDOUS;
}

export const POLLUTANT_DEFINITIONS = {
  pm2_5: {
    name: 'Fine Particles',
    formula: 'PM2.5',
    unit: 'µg/m³',
    whoGuideline: 15, // 24h mean
    whoAnnual: 5,
    description: 'Microscopic particles ≤ 2.5 micrometers that penetrate deep into lung alveoli and bloodstream.',
    sources: 'Vehicle combustion, power plants, wildfire smoke, residential wood burning.'
  },
  pm10: {
    name: 'Coarse Particles',
    formula: 'PM10',
    unit: 'µg/m³',
    whoGuideline: 45, // 24h mean
    whoAnnual: 15,
    description: 'Inhalable particles ≤ 10 micrometers affecting upper airways and respiratory passages.',
    sources: 'Construction dust, road turbulence, industrial crushing, wind-blown soil.'
  },
  o3: {
    name: 'Ground-level Ozone',
    formula: 'O3',
    unit: 'µg/m³',
    whoGuideline: 100, // 8h mean
    description: 'Secondary pollutant formed when sunlight triggers chemical reactions between NOx and VOCs.',
    sources: 'Automobile exhaust + chemical solvents reacting under strong sunlight.'
  },
  no2: {
    name: 'Nitrogen Dioxide',
    formula: 'NO2',
    unit: 'µg/m³',
    whoGuideline: 25, // 24h mean
    description: 'Pungent reddish-brown gas irritating airway lining and aggravating asthma.',
    sources: 'High-temperature diesel combustion, gas stoves, urban power generation.'
  },
  so2: {
    name: 'Sulphur Dioxide',
    formula: 'SO2',
    unit: 'µg/m³',
    whoGuideline: 40, // 24h mean
    description: 'Colorless gas with pungent odor causing acute bronchoconstriction in asthmatics.',
    sources: 'Fossil fuel burning containing sulphur, industrial smelting, maritime shipping.'
  },
  co: {
    name: 'Carbon Monoxide',
    formula: 'CO',
    unit: 'mg/m³',
    whoGuideline: 4, // 24h mean
    description: 'Odourless gas binding to haemoglobin, reducing oxygen delivery to vital organs.',
    sources: 'Incomplete combustion in motor vehicles, unvented heating appliances.'
  }
};
