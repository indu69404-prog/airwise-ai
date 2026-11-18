/**
 * AirWise AI - Calibrated Environmental Sample Data
 * NOTE: This dataset provides realistic, multi-pollutant sample data for
 * UI development, layout testing, and fallback scenarios.
 * It is clearly labeled as sample data in the UI.
 */

export const CITIES_DATA = [
  {
    id: 'san-francisco',
    name: 'San Francisco',
    region: 'California, United States',
    coordinates: { lat: 37.7749, lon: -122.4194 },
    current: {
      aqi: 32,
      europeanAqi: 22,
      primaryPollutant: 'PM2.5',
      primaryValue: '7.8 µg/m³',
      temperature: 18,
      humidity: 64,
      windSpeed: 14,
      uvIndex: 4,
      condition: 'Coastal Breeze & Clear',
      updatedAt: '10 mins ago',
      change24h: -6,
      whoComparison: '0.5x WHO 24h Guideline (Safe)',
      pollutants: {
        pm2_5: 7.8,
        pm10: 16.2,
        o3: 42.0,
        no2: 14.1,
        so2: 3.2,
        co: 0.4
      }
    }
  },
  {
    id: 'london',
    name: 'London',
    region: 'Greater London, United Kingdom',
    coordinates: { lat: 51.5074, lon: -0.1278 },
    current: {
      aqi: 68,
      europeanAqi: 48,
      primaryPollutant: 'NO2',
      primaryValue: '34.2 µg/m³',
      temperature: 14,
      humidity: 78,
      windSpeed: 11,
      uvIndex: 2,
      condition: 'Overcast & Low Dispersal',
      updatedAt: '15 mins ago',
      change24h: +12,
      whoComparison: '1.4x WHO 24h Guideline',
      pollutants: {
        pm2_5: 18.5,
        pm10: 31.0,
        o3: 28.4,
        no2: 34.2,
        so2: 5.6,
        co: 0.8
      }
    }
  },
  {
    id: 'tokyo',
    name: 'Tokyo',
    region: 'Kanto, Japan',
    coordinates: { lat: 35.6762, lon: 139.6503 },
    current: {
      aqi: 28,
      europeanAqi: 19,
      primaryPollutant: 'O3',
      primaryValue: '38.0 µg/m³',
      temperature: 20,
      humidity: 55,
      windSpeed: 9,
      uvIndex: 5,
      condition: 'Clear Sky & Good Ventilation',
      updatedAt: '8 mins ago',
      change24h: -4,
      whoComparison: '0.4x WHO 24h Guideline (Safe)',
      pollutants: {
        pm2_5: 6.2,
        pm10: 14.0,
        o3: 38.0,
        no2: 12.0,
        so2: 2.1,
        co: 0.3
      }
    }
  },
  {
    id: 'delhi',
    name: 'New Delhi',
    region: 'NCR, India',
    coordinates: { lat: 28.6139, lon: 77.2090 },
    current: {
      aqi: 184,
      europeanAqi: 92,
      primaryPollutant: 'PM2.5',
      primaryValue: '118.4 µg/m³',
      temperature: 27,
      humidity: 48,
      windSpeed: 5,
      uvIndex: 6,
      condition: 'Hazy & Thermal Inversion',
      updatedAt: '5 mins ago',
      change24h: +28,
      whoComparison: '7.9x WHO 24h Guideline (Hazardous)',
      pollutants: {
        pm2_5: 118.4,
        pm10: 210.0,
        o3: 65.2,
        no2: 58.7,
        so2: 19.4,
        co: 2.6
      }
    }
  },
  {
    id: 'paris',
    name: 'Paris',
    region: 'Île-de-France, France',
    coordinates: { lat: 48.8566, lon: 2.3522 },
    current: {
      aqi: 52,
      europeanAqi: 36,
      primaryPollutant: 'PM2.5',
      primaryValue: '13.1 µg/m³',
      temperature: 16,
      humidity: 62,
      windSpeed: 12,
      uvIndex: 3,
      condition: 'Mild Breeze & Partly Cloudy',
      updatedAt: '12 mins ago',
      change24h: -2,
      whoComparison: '0.9x WHO 24h Guideline',
      pollutants: {
        pm2_5: 13.1,
        pm10: 22.4,
        o3: 35.8,
        no2: 26.0,
        so2: 4.0,
        co: 0.5
      }
    }
  },
  {
    id: 'new-york',
    name: 'New York',
    region: 'New York, United States',
    coordinates: { lat: 40.7128, lon: -74.0060 },
    current: {
      aqi: 46,
      europeanAqi: 30,
      primaryPollutant: 'PM2.5',
      primaryValue: '11.0 µg/m³',
      temperature: 15,
      humidity: 58,
      windSpeed: 16,
      uvIndex: 3,
      condition: 'Fair & Moderate Mixing',
      updatedAt: '20 mins ago',
      change24h: -8,
      whoComparison: '0.7x WHO 24h Guideline (Safe)',
      pollutants: {
        pm2_5: 11.0,
        pm10: 19.5,
        o3: 44.0,
        no2: 22.5,
        so2: 4.8,
        co: 0.6
      }
    }
  }
];

export const HOURLY_FORECAST_DATA = [
  { time: '00:00', aqi: 28, pm25: 6.5, pm10: 14, o3: 20, no2: 12 },
  { time: '02:00', aqi: 26, pm25: 6.0, pm10: 13, o3: 18, no2: 10 },
  { time: '04:00', aqi: 24, pm25: 5.8, pm10: 12, o3: 16, no2: 9 },
  { time: '06:00', aqi: 32, pm25: 7.8, pm10: 16, o3: 22, no2: 15 },
  { time: '08:00', aqi: 48, pm25: 11.5, pm10: 24, o3: 28, no2: 26 }, // Morning rush hour
  { time: '10:00', aqi: 42, pm25: 10.2, pm10: 21, o3: 36, no2: 20 },
  { time: '12:00', aqi: 36, pm25: 8.9, pm10: 18, o3: 45, no2: 16 }, // Solar peak (Ozone rises)
  { time: '14:00', aqi: 38, pm25: 9.1, pm10: 19, o3: 50, no2: 15 },
  { time: '16:00', aqi: 44, pm25: 10.8, pm10: 22, o3: 46, no2: 19 },
  { time: '18:00', aqi: 56, pm25: 14.2, pm10: 28, o3: 38, no2: 32 }, // Evening rush hour
  { time: '20:00', aqi: 45, pm25: 11.0, pm10: 22, o3: 28, no2: 22 },
  { time: '22:00', aqi: 35, pm25: 8.5, pm10: 17, o3: 24, no2: 16 },
];

export const WEEKLY_FORECAST_DATA = [
  { day: 'Mon', aqi: 32, maxAqi: 45, minAqi: 24, weather: 'Sunny', wind: '14 km/h' },
  { day: 'Tue', aqi: 38, maxAqi: 52, minAqi: 28, weather: 'Partly Cloudy', wind: '12 km/h' },
  { day: 'Wed', aqi: 44, maxAqi: 58, minAqi: 30, weather: 'Breezy', wind: '18 km/h' },
  { day: 'Thu', aqi: 55, maxAqi: 68, minAqi: 35, weather: 'Warm & Still', wind: '7 km/h' },
  { day: 'Fri', aqi: 48, maxAqi: 62, minAqi: 32, weather: 'Light Rain', wind: '16 km/h' },
  { day: 'Sat', aqi: 28, maxAqi: 36, minAqi: 20, weather: 'Clear & Fresh', wind: '22 km/h' },
  { day: 'Sun', aqi: 26, maxAqi: 34, minAqi: 18, weather: 'Sunny & Crisp', wind: '15 km/h' },
];

export const USER_PERSONAS = [
  {
    id: 'general',
    name: 'General Public',
    icon: 'User',
    description: 'Standard healthy urban resident with typical outdoor routines.',
    profileNotes: 'No chronic respiratory conditions; follows general wellness standards.'
  },
  {
    id: 'asthmatic',
    name: 'Sensitive / Asthmatic',
    icon: 'HeartPulse',
    description: 'Individuals with asthma, COPD, bronchitis, or chronic allergic rhinitis.',
    profileNotes: 'High sensitivity to PM2.5, NO2 spikes, and cold dry air.'
  },
  {
    id: 'athlete',
    name: 'Outdoor Athlete / Runner',
    icon: 'Flame',
    description: 'Endurance runners, cyclists, and fitness enthusiasts with high minute ventilation.',
    profileNotes: 'Inhales 10-15x more air volume during high-intensity training.'
  },
  {
    id: 'parent',
    name: 'Parent with Young Children',
    icon: 'Baby',
    description: 'Caring for infants or children whose lungs and immune systems are developing.',
    profileNotes: 'Children breathe faster and absorb higher pollutant concentrations per kg body mass.'
  },
  {
    id: 'elderly',
    name: 'Senior Citizen',
    icon: 'ShieldCheck',
    description: 'Older adults (65+) with potential cardiovascular or pulmonary vulnerabilities.',
    profileNotes: 'Fine particulates increase blood pressure and strain the vascular system.'
  }
];

export const PERSONA_RECOMMENDATIONS = {
  general: {
    badge: 'Standard Wellness Protocol',
    headline: 'Safe for All Normal Urban Activities',
    outdoorScore: '95/100',
    actions: [
      {
        title: 'Outdoor Exercise',
        desc: 'Optimal conditions for jogging, cycling, and park walks. Air pollution is well below health thresholds.',
        status: 'Safe',
        badgeColor: 'emerald'
      },
      {
        title: 'Home Ventilation',
        desc: 'Open windows freely between 07:00 and 11:00 AM to flush indoor CO2 and introduce fresh oxygen.',
        status: 'Recommended',
        badgeColor: 'emerald'
      },
      {
        title: 'Respiratory Protection',
        desc: 'No protective mask required under current ambient readings.',
        status: 'Not Needed',
        badgeColor: 'slate'
      }
    ]
  },
  asthmatic: {
    badge: 'Asthma Caution Advisory',
    headline: 'Maintain Inhaler Access During Traffic Spikes',
    outdoorScore: '80/100',
    actions: [
      {
        title: 'Exercise Precaution',
        desc: 'Stick to aerobic workouts during midday or early evening. Avoid heavily trafficked main boulevards.',
        status: 'Moderate Caution',
        badgeColor: 'amber'
      },
      {
        title: 'Home Ventilation',
        desc: 'Air out rooms only after morning rush hour (10:00 - 14:00) when NO2 exhaust disperses.',
        status: 'Timed Window',
        badgeColor: 'teal'
      },
      {
        title: 'Personal Inhaler',
        desc: 'Keep quick-relief bronchodilator accessible if entering underground subway corridors or bus depots.',
        status: 'Preparedness',
        badgeColor: 'sky'
      }
    ]
  },
  athlete: {
    badge: 'High-Ventilation Athletic Protocol',
    headline: 'Prime Window for High-Intensity Cadence Work',
    outdoorScore: '92/100',
    actions: [
      {
        title: 'Best Training Window',
        desc: 'Schedule interval or threshold sessions before 09:00 AM or after 19:30 PM for lowest ambient ozone.',
        status: 'Optimal 06:00-09:00',
        badgeColor: 'emerald'
      },
      {
        title: 'Route Selection',
        desc: 'Choose coastal paths, waterfronts, or dense urban parks. Tree canopies reduce particle exposure by ~35%.',
        status: 'Green Routes',
        badgeColor: 'emerald'
      },
      {
        title: 'Hydration & Recovery',
        desc: 'Air particulate levels are benign. Standard electrolyte rehydration with antioxidant rich nutrition.',
        status: 'Standard',
        badgeColor: 'slate'
      }
    ]
  },
  parent: {
    badge: 'Pediatric Care Guidance',
    headline: 'Excellent Outdoor Play Conditions for Strollers & Kids',
    outdoorScore: '94/100',
    actions: [
      {
        title: 'Stroller Walking Height',
        desc: 'Current sidewalk PM2.5 is low. Safe for stroller walks; avoid idling diesel vehicle zones at intersections.',
        status: 'Safe to Stroll',
        badgeColor: 'emerald'
      },
      {
        title: 'School & Playground Play',
        desc: 'Unrestricted outdoor recess and sports activities. UV index is moderate (SPF 30 recommended).',
        status: 'Unrestricted',
        badgeColor: 'emerald'
      },
      {
        title: 'Nursery Air Check',
        desc: 'Keep nursery humidity at 45-55% to protect infant nasal mucus membranes against seasonal irritants.',
        status: 'Humidity Check',
        badgeColor: 'teal'
      }
    ]
  },
  elderly: {
    badge: 'Senior Cardiovascular Support',
    headline: 'Gentle Outdoor Strolls Fully Encouraged',
    outdoorScore: '90/100',
    actions: [
      {
        title: 'Walking Schedule',
        desc: 'Morning sunlight walks between 08:30 and 10:30 AM support circadian rhythm and bone density.',
        status: 'Recommended',
        badgeColor: 'emerald'
      },
      {
        title: 'Hydration & Heart Rate',
        desc: 'Maintain steady hydration. Current air causes zero vasoconstriction or blood pressure stress.',
        status: 'Low Stress',
        badgeColor: 'emerald'
      },
      {
        title: 'Evening Caution',
        desc: 'If temperatures drop suddenly, wrap a scarf around nose and mouth to warm incoming airflow.',
        status: 'Thermal Tip',
        badgeColor: 'sky'
      }
    ]
  }
};

export const DAILY_ROUTINE_SLOTS = [
  {
    time: '06:00 - 08:30',
    title: 'Early Morning Aerobics & Jogging',
    status: 'Optimal',
    rating: '5/5',
    color: 'emerald',
    badge: 'Best Outdoor Window',
    aqi: 28,
    details: 'Lowest particulate accumulation of the 24-hour cycle. Ideal for deep lung ventilation and cardio.',
    recommendation: 'Run, cycle, and complete strenuous outdoor workouts now.'
  },
  {
    time: '08:30 - 10:00',
    title: 'Morning Commute & Rush Hour',
    status: 'Moderate',
    rating: '3.5/5',
    color: 'teal',
    badge: 'Traffic Exhalation',
    aqi: 48,
    details: 'Transient spike in NO2 and ultrafine particles near highways and arterial transit junctions.',
    recommendation: 'Prefer underground metro or bike trails set back 50m from major road arteries.'
  },
  {
    time: '10:00 - 13:00',
    title: 'Midday Natural Home Ventilation',
    status: 'Recommended',
    rating: '4.8/5',
    color: 'emerald',
    badge: 'Airing Window',
    aqi: 36,
    details: 'Traffic exhaust disperses into rising atmospheric boundary layer. Fresh ambient air stream.',
    recommendation: 'Open cross-ventilation windows for 20-30 minutes across opposing rooms.'
  },
  {
    time: '13:00 - 16:30',
    title: 'Afternoon Ozone Monitoring',
    status: 'Good',
    rating: '4.2/5',
    color: 'teal',
    badge: 'Ozone Peak',
    aqi: 40,
    details: 'Photochemical ground-level ozone peaks under midday sun; particulate matter remains safe.',
    recommendation: 'General recreation safe. Asthmatics should prefer indoor gym work if sensitive to ozone.'
  },
  {
    time: '17:00 - 19:30',
    title: 'Evening Rush Commute',
    status: 'Moderate',
    rating: '3/5',
    color: 'amber',
    badge: 'Congestion Spike',
    aqi: 56,
    details: 'Peak vehicle brake dust and nitrogen oxides near bumper-to-bumper city choke points.',
    recommendation: 'Set vehicle ventilation to internal recirculation mode when in stationary traffic.'
  },
  {
    time: '20:00 - 23:00',
    title: 'Night Cool Down & Rest',
    status: 'Optimal',
    rating: '4.9/5',
    color: 'emerald',
    badge: 'Night Cleanse',
    aqi: 34,
    details: 'Cooler surface winds cleanse the urban canopy. Clean air enters bedroom living quarters.',
    recommendation: 'Set bedroom HEPA purifier to silent sleep mode for continuous nighttime filtering.'
  }
];

export const INDOOR_ROOMS_DATA = [
  {
    id: 'living',
    name: 'Living Room',
    area: '28 m² / 300 sq ft',
    indoorAqi: 24,
    co2: '580 ppm',
    humidity: '48%',
    riskLevel: 'Low Risk',
    riskColor: 'emerald',
    purifierCadr: '220 m³/h recommended',
    tips: [
      'High open-volume space: Keep interior doors ajar for cross-circulation.',
      'Place Boston Fern or Peace Lily to capture trace carpet formaldehyde.',
      'Vacuum with certified HEPA-exhaust vacuum twice weekly.'
    ]
  },
  {
    id: 'bedroom',
    name: 'Master Bedroom',
    area: '18 m² / 195 sq ft',
    indoorAqi: 18,
    co2: '720 ppm',
    humidity: '52%',
    riskLevel: 'Excellent',
    riskColor: 'emerald',
    purifierCadr: '150 m³/h recommended',
    tips: [
      'Operate whisper-quiet True HEPA purifier 1 hour prior to sleep.',
      'Snake Plant (Sansevieria) converts CO2 to Oxygen throughout the night.',
      'Wash bed linens in 60°C water to eradicate microscopic dust mite antigens.'
    ]
  },
  {
    id: 'kitchen',
    name: 'Kitchen',
    area: '14 m² / 150 sq ft',
    indoorAqi: 54,
    co2: '890 ppm',
    humidity: '62%',
    riskLevel: 'Moderate (Cooking VOCs)',
    riskColor: 'amber',
    purifierCadr: '280 m³/h recommended',
    tips: [
      'Always engage range exhaust hood on HIGH 2 minutes before igniting gas burners.',
      'Gas stoves emit benzene and NO2; switch to induction where feasible.',
      'Wipe down grease splatter immediately to prevent aerosolized fatty acid odor.'
    ]
  },
  {
    id: 'office',
    name: 'Home Office',
    area: '12 m² / 130 sq ft',
    indoorAqi: 22,
    co2: '940 ppm',
    humidity: '44%',
    riskLevel: 'Elevated CO2 Alert',
    riskColor: 'teal',
    purifierCadr: '120 m³/h recommended',
    tips: [
      'CO2 exceeding 900 ppm reduces executive cognitive focus by up to 15%.',
      'Crack door 2 inches or open window for 5 minutes every 60 minutes.',
      'Keep Zamioculcas (ZZ Plant) for resilient indoor air oxygenation.'
    ]
  }
];

export const ECO_TRAVEL_MODES = [
  {
    mode: 'Electric Metro / Subway',
    icon: 'Train',
    travelTime: '18 mins',
    exposureRisk: 'Low Exposure',
    exposureColor: 'emerald',
    co2Emissions: '0.12 kg CO2',
    savingsVsCar: '92% CO2 Reduction',
    ecoScore: 98,
    verdict: 'Best balance of ultra-low emissions and zero street-level exhaust inhalation.'
  },
  {
    mode: 'Bicycle / E-Bike',
    icon: 'Bike',
    travelTime: '22 mins',
    exposureRisk: 'Low (Using Greenways)',
    exposureColor: 'emerald',
    co2Emissions: '0.00 kg CO2',
    savingsVsCar: '100% Zero Direct CO2',
    ecoScore: 95,
    verdict: 'Healthiest active mobility choice. Cuts travel exposure if using park greenways.'
  },
  {
    mode: 'Walking / Pedestrian',
    icon: 'Footprints',
    travelTime: '38 mins',
    exposureRisk: 'Moderate (Sidewalks)',
    exposureColor: 'teal',
    co2Emissions: '0.00 kg CO2',
    savingsVsCar: '100% Zero Direct CO2',
    ecoScore: 90,
    verdict: 'Zero footprint. Stay 1-2 blocks away from congested 4-lane vehicle corridors.'
  },
  {
    mode: 'Electric Vehicle / EV Rideshare',
    icon: 'Zap',
    travelTime: '16 mins',
    exposureRisk: 'Cabin Filtered',
    exposureColor: 'teal',
    co2Emissions: '0.35 kg CO2',
    savingsVsCar: '76% CO2 Reduction',
    ecoScore: 82,
    verdict: 'Clean propulsion; in-cabin HEPA filter protects passengers from ambient tailpipes.'
  },
  {
    mode: 'Gasoline Private Car',
    icon: 'Car',
    travelTime: '20 mins (Traffic)',
    exposureRisk: 'Moderate (Idle Exhaust)',
    exposureColor: 'amber',
    co2Emissions: '1.45 kg CO2',
    savingsVsCar: 'Baseline High Emitter',
    ecoScore: 35,
    verdict: 'Emits 1.45 kg CO2 per 10km trip. Contributes to neighborhood NOx and PM2.5.'
  }
];

export const SAMPLE_CHAT_QUESTIONS = [
  "Is it safe for an asthmatic person to run outside right now?",
  "How does current PM2.5 compare with the WHO annual guideline?",
  "What type of indoor air purifier CADR is needed for a 25m² room?",
  "Why is ground-level ozone higher in the sunny afternoon?",
  "Which transport method minimizes personal exposure during rush hour?",
  "What houseplants are scientifically proven to reduce indoor VOCs?"
];
