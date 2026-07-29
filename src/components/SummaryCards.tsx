import React from 'react';
import { Plane, Package, Scale, Box, ArrowRight } from 'lucide-react';
import { ForwardingSummary } from '../types';

interface SummaryCardsProps {
  summary: ForwardingSummary;
}

export const SummaryCards: React.FC<SummaryCardsProps> = ({ summary }) => {
  return (
    <div className="mb-6">
      
      {/* Air Freight Primary KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Card 1: Total Packages */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>合計個数 (TOTAL PCS)</span>
            <Package className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="mt-3">
            <span className="text-3xl font-extrabold text-white font-mono">{summary.totalQty}</span>
            <span className="text-xs text-slate-400 ml-1.5 font-sans font-medium">Units</span>
          </div>
        </div>

        {/* Card 2: Gross Weight */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>総重量 (TOTAL G/W)</span>
            <Scale className="w-4 h-4 text-blue-400" />
          </div>
          <div className="mt-3">
            <span className="text-3xl font-extrabold text-slate-100 font-mono">{summary.totalGrossWeightKg.toLocaleString()}</span>
            <span className="text-xs text-slate-400 ml-1.5 font-sans font-medium">kg</span>
          </div>
        </div>

        {/* Card 3: Total Volume CBM */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>総容積 (TOTAL VOLUME)</span>
            <Box className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="mt-3">
            <span className="text-3xl font-extrabold text-indigo-400 font-mono">{summary.totalCbm.toFixed(3)}</span>
            <span className="text-xs text-slate-400 ml-1.5 font-sans font-medium">M³ (CBM)</span>
          </div>
        </div>

        {/* Card 4: Air Chargeable Weight (High Impact Hero Metric) */}
        <div className="bg-gradient-to-br from-indigo-950 via-slate-900 to-emerald-950/60 border border-emerald-500/40 rounded-2xl p-4 shadow-xl flex flex-col justify-between relative overflow-hidden">
          <div className="flex items-center justify-between text-emerald-300 text-xs font-bold tracking-wider">
            <span className="flex items-center gap-1.5 uppercase">
              <Plane className="w-4 h-4 text-emerald-400" /> 見積適用重量 (CHARGEABLE WEIGHT)
            </span>
            {summary.isVolumeHeavy ? (
              <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded font-mono font-bold">
                容積勝ち
              </span>
            ) : (
              <span className="text-[10px] bg-blue-500/20 text-blue-300 border border-blue-500/40 px-2 py-0.5 rounded font-mono font-bold">
                重量勝ち
              </span>
            )}
          </div>
          
          <div className="mt-2 flex items-baseline justify-between">
            <div>
              <span className="text-3xl sm:text-4xl font-black text-emerald-400 font-mono tracking-tight">
                {summary.airChargeableWeightKg.toLocaleString()}
              </span>
              <span className="text-xs font-bold text-emerald-500 ml-1.5">KG</span>
            </div>
            
            <div className="w-10 h-10 bg-emerald-600 rounded-full flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <ArrowRight className="w-5 h-5 text-white" />
            </div>
          </div>

          <div className="mt-2 text-[11px] text-slate-300 font-mono flex items-center justify-between">
            <span>容積重量: {summary.airVolumetricWeightKg.toLocaleString()} kg</span>
            <span className="text-slate-400">W/M (1:600)</span>
          </div>
        </div>

      </div>

    </div>
  );
};
