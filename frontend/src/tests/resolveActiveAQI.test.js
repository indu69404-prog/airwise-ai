import { describe, it, expect } from 'vitest';
import { 
  resolveActiveAQI, 
  getIndianNAQIInfo, 
  getUSAQIInfo, 
  getEUAQIInfo 
} from '../utils/aqiUtils';

const MOCK_LIVE_DATA = {
  standards: {
    indian_naqi: {
      standard: 'Indian National AQI (CPCB)',
      scale: '0-500',
      value: 299,
      category: 'Poor',
      prominent_pollutant: 'PM2.5'
    },
    us_aqi: {
      standard: 'United States EPA AQI',
      scale: '0-500',
      value: 165,
      category: 'Unhealthy'
    },
    european_aqi: {
      standard: 'European AQI (EEA)',
      scale: '0-100+',
      value: 109,
      category: 'Very Poor'
    }
  },
  pollutants: {
    pm2_5: { value: 119.7, unit: 'µg/m³' }
  }
};

describe('resolveActiveAQI - Unified AQI Source of Truth', () => {
  it('correctly resolves Indian NAQI without mixing labels or values', () => {
    const result = resolveActiveAQI(MOCK_LIVE_DATA, 'IN');
    expect(result.value).toBe(299);
    expect(result.category).toBe('Poor');
    expect(result.standardLabel).toContain('Indian NAQI');
    expect(result.maxScale).toBe(500);
    expect(result.severity).toBe(3);
    expect(result.isUnhealthy).toBe(true);
  });

  it('correctly resolves European AQI (EEA) and fixes the 109 vs 299 bug', () => {
    const result = resolveActiveAQI(MOCK_LIVE_DATA, 'EU');
    // Must return European value 109, NOT Indian value 299!
    expect(result.value).toBe(109);
    expect(result.category).toBe('Very Poor');
    expect(result.standardLabel).toBe('European AQI (EEA)');
    expect(result.maxScale).toBe(100);
    // Severity must be 4 (Very Poor) on EU scale, NOT misclassified as Moderate Caution!
    expect(result.severity).toBe(4);
    expect(result.isUnhealthy).toBe(true);
  });

  it('correctly resolves US EPA AQI', () => {
    const result = resolveActiveAQI(MOCK_LIVE_DATA, 'US');
    expect(result.value).toBe(165);
    expect(result.category).toBe('Unhealthy');
    expect(result.standardLabel).toBe('US EPA AQI');
    expect(result.maxScale).toBe(500);
    expect(result.severity).toBe(3);
  });

  it('handles null/standby data gracefully without crashing', () => {
    const emptyResult = resolveActiveAQI(null, 'IN');
    expect(emptyResult.value).toBeNull();
    expect(emptyResult.category).toBe('Standby');
    expect(emptyResult.severity).toBe(-1);
    expect(emptyResult.isHealthy).toBe(false);
  });
});

describe('Individual Standard Level Classifications', () => {
  it('classifies European AQI breakpoints according to EEA standards', () => {
    expect(getEUAQIInfo(15).label).toBe('Very Good');
    expect(getEUAQIInfo(35).label).toBe('Good');
    expect(getEUAQIInfo(65).label).toBe('Medium');
    expect(getEUAQIInfo(85).label).toBe('Poor');
    expect(getEUAQIInfo(109).label).toBe('Very Poor');
  });

  it('classifies Indian NAQI breakpoints according to CPCB guidelines', () => {
    expect(getIndianNAQIInfo(30).label).toBe('Good');
    expect(getIndianNAQIInfo(80).label).toBe('Satisfactory');
    expect(getIndianNAQIInfo(150).label).toBe('Moderate');
    expect(getIndianNAQIInfo(250).label).toBe('Poor');
    expect(getIndianNAQIInfo(350).label).toBe('Very Poor');
    expect(getIndianNAQIInfo(450).label).toBe('Severe');
  });
});
