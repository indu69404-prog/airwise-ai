import React from 'react';
import { 
  CloudFog, 
  Wind, 
  Sun, 
  Factory, 
  Flame, 
  Car, 
  Info,
  HelpCircle
} from 'lucide-react';
import { POLLUTANT_DEFINITIONS } from '../../utils/aqiUtils';

export default function PollutantGrid({ selectedCity }) {
  const pollutants = selectedCity.current.pollutants;

  const pollutantList = [
    {
      key: 'pm2_5',
      value: pollutants.pm2_5,
      def: POLLUTANT_DEFINITIONS.pm2_5,
      icon: CloudFog,
      ratio: Math.min((pollutants.pm2_5 / 35) * 100, 100),
      isElevated: pollutants.pm2_5 > POLLUTANT_DEFINITIONS.pm2_5.whoGuideline
    },
    {
      key: 'pm10',
      value: pollutants.pm10,
      def: POLLUTANT_DEFINITIONS.pm10,
      icon: Wind,
      ratio: Math.min((pollutants.pm10 / 50) * 100, 100),
      isElevated: pollutants.pm10 > POLLUTANT_DEFINITIONS.pm10.whoGuideline
    },
    {
      key: 'o3',
      value: pollutants.o3,
      def: POLLUTANT_DEFINITIONS.o3,
      icon: Sun,
      ratio: Math.min((pollutants.o3 / 100) * 100, 100),
      isElevated: pollutants.o3 > POLLUTANT_DEFINITIONS.o3.whoGuideline
    },
    {
      key: 'no2',
      value: pollutants.no2,
      def: POLLUTANT_DEFINITIONS.no2,
      icon: Car,
      ratio: Math.min((pollutants.no2 / 40) * 100, 100),
      isElevated: pollutants.no2 > POLLUTANT_DEFINITIONS.no2.whoGuideline
    },
    {
      key: 'so2',
      value: pollutants.so2,
      def: POLLUTANT_DEFINITIONS.so2,
      icon: Factory,
      ratio: Math.min((pollutants.so2 / 40) * 100, 100),
      isElevated: pollutants.so2 > POLLUTANT_DEFINITIONS.so2.whoGuideline
    },
    {
      key: 'co',
      value: pollutants.co,
      def: POLLUTANT_DEFINITIONS.co,
      icon: Flame,
      ratio: Math.min((pollutants.co / 4) * 100, 100),
      isElevated: pollutants.co > POLLUTANT_DEFINITIONS.co.whoGuideline
    }
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-navy-900">Key Atmospheric Pollutants</h2>
          <p className="text-xs text-navy-500 font-medium">
            Live telemetry breakdown against World Health Organization (WHO) 24-hour guidelines
          </p>
        </div>
        <span className="text-xs text-navy-400 font-mono hidden sm:inline">6 Core Parameters</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {pollutantList.map((item) => {
          const Icon = item.icon;
          return (
            <div 
              key={item.key}
              className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-card hover:shadow-card-hover transition-all duration-200 flex flex-col justify-between space-y-4 group"
            >
              {/* Header */}
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-2.5">
                  <div className="w-9 h-9 rounded-xl bg-slate-50 text-brand-teal flex items-center justify-center border border-slate-100 group-hover:bg-teal-50 transition-colors">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-navy-900 flex items-center space-x-1.5">
                      <span>{item.def.formula}</span>
                      <span className="text-[11px] font-normal text-navy-500">({item.def.name})</span>
                    </h3>
                    <p className="text-[10px] text-navy-400 font-medium">WHO Limit: {item.def.whoGuideline} {item.def.unit}</p>
                  </div>
                </div>

                <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                  item.isElevated 
                    ? 'bg-amber-50 text-amber-700 border border-amber-200' 
                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                }`}>
                  {item.isElevated ? 'Elevated' : 'Safe'}
                </span>
              </div>

              {/* Value & Progress Bar */}
              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-black text-navy-900 tracking-tight">
                    {item.value}
                  </span>
                  <span className="text-xs font-semibold text-navy-400">
                    {item.def.unit}
                  </span>
                </div>

                {/* Progress bar relative to WHO limit */}
                <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                  <div 
                    className={`h-full rounded-full transition-all duration-700 ${
                      item.isElevated ? 'bg-amber-500' : 'bg-brand-emerald'
                    }`}
                    style={{ width: `${Math.min(item.ratio, 100)}%` }}
                  />
                </div>
              </div>

              {/* Description & Sources */}
              <div className="pt-2 border-t border-slate-100 text-[11px] text-navy-600 space-y-1">
                <p className="line-clamp-2 leading-relaxed">
                  {item.def.description}
                </p>
                <p className="text-[10px] text-navy-400 truncate">
                  <strong className="text-navy-500">Source:</strong> {item.def.sources}
                </p>
              </div>

            </div>
          );
        })}
      </div>
    </div>
  );
}
