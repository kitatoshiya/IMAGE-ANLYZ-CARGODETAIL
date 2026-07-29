import React, { useState } from 'react';
import { X, Printer, Ship, Plane, Calculator, Building, FileSpreadsheet, CheckCircle2 } from 'lucide-react';
import { CargoItem, ForwardingSummary } from '../types';

interface QuotationModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: CargoItem[];
  summary: ForwardingSummary;
}

export const QuotationModal: React.FC<QuotationModalProps> = ({
  isOpen,
  onClose,
  items,
  summary,
}) => {
  const [shipperName, setShipperName] = useState('〇〇商事株式会社 物流部 御中');
  const [destination, setDestination] = useState('LOS ANGELES (LAX / USLAX)');
  const [airRatePerKg, setAirRatePerKg] = useState<number>(4.50); // USD
  const [oceanRatePerRt, setOceanRatePerRt] = useState<number>(65.00); // USD
  const [exchangeRate, setExchangeRate] = useState<number>(155.0); // JPY/USD
  const [fuelSurchargePerKg, setFuelSurchargePerKg] = useState<number>(1.20); // USD

  if (!isOpen) return null;

  // Estimation math
  const estimatedAirFreightUsd = (summary.airChargeableWeightKg * (airRatePerKg + fuelSurchargePerKg));
  const estimatedAirFreightJpy = estimatedAirFreightUsd * exchangeRate;

  const estimatedOceanFreightUsd = summary.oceanRevenueTon * oceanRatePerRt;
  const estimatedOceanFreightJpy = estimatedOceanFreightUsd * exchangeRate;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden my-8 max-h-[90vh] flex flex-col">
        
        {/* Modal Header */}
        <div className="p-4 bg-slate-925 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Printer className="w-5 h-5 text-indigo-400" />
            <h2 className="text-base font-bold text-white">
              国際貨物 見積算定 & スペース照会用シート作成
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs text-slate-200 printable-area">
          
          {/* Document Header */}
          <div className="border-b border-slate-800 pb-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-lg font-bold text-white tracking-wide uppercase">
                INTERNATIONAL FREIGHT SPECIFICATION & ESTIMATE
              </h1>
              <p className="text-slate-400 text-xs">フォワーダー国際輸送 容積重量算定 & 見積事前確認書</p>
            </div>
            <div className="text-right text-slate-400 text-xs font-mono">
              <p>発行日: {new Date().toLocaleDateString('ja-JP')}</p>
              <p>管理番号: EST-{Math.floor(Math.random() * 899999 + 100000)}</p>
            </div>
          </div>

          {/* Form Settings for Quote Preview */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-950 p-4 rounded-xl border border-slate-850">
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">荷主・宛先名 (Shipper / Consignee)</label>
              <input
                type="text"
                value={shipperName}
                onChange={(e) => setShipperName(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded p-1.5 text-xs text-white"
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">仕向地 (POD / Airport)</label>
              <input
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded p-1.5 text-xs text-white"
              />
            </div>
          </div>

          {/* Cargo Breakdown Table */}
          <div>
            <h3 className="font-bold text-sm text-indigo-300 mb-2">1. 貨物梱包明細 サマリー</h3>
            <table className="w-full text-left text-xs border border-slate-800 border-collapse">
              <thead>
                <tr className="bg-slate-950 text-slate-400 font-mono text-[11px]">
                  <th className="p-2 border border-slate-800">#</th>
                  <th className="p-2 border border-slate-800">品名/備考</th>
                  <th className="p-2 border border-slate-800 text-center">Qty</th>
                  <th className="p-2 border border-slate-800 text-center">梱包</th>
                  <th className="p-2 border border-slate-800 text-right">L×W×H (cm)</th>
                  <th className="p-2 border border-slate-800 text-right">実重量 (kg)</th>
                  <th className="p-2 border border-slate-800 text-right">容積 (CBM)</th>
                  <th className="p-2 border border-slate-800 text-right">航空CW (kg)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 font-mono">
                {items.map((item, idx) => (
                  <tr key={item.id} className="hover:bg-slate-850/50">
                    <td className="p-2 border border-slate-800 text-center">{idx + 1}</td>
                    <td className="p-2 border border-slate-800 font-sans">{item.description}</td>
                    <td className="p-2 border border-slate-800 text-center font-bold">{item.qty}</td>
                    <td className="p-2 border border-slate-800 text-center">{item.unit}</td>
                    <td className="p-2 border border-slate-800 text-right">
                      {item.lengthCm} × {item.widthCm} × {item.heightCm}
                    </td>
                    <td className="p-2 border border-slate-800 text-right">{item.totalWeightKg.toLocaleString()}</td>
                    <td className="p-2 border border-slate-800 text-right">{item.totalCbm.toFixed(3)}</td>
                    <td className="p-2 border border-slate-800 text-right font-bold text-emerald-300">
                      {item.chargeableWeightKg.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-950 font-bold font-mono text-indigo-300">
                <tr>
                  <td colSpan={2} className="p-2 border border-slate-800 text-right">合計 (TOTALS)</td>
                  <td className="p-2 border border-slate-800 text-center">{summary.totalQty}</td>
                  <td className="p-2 border border-slate-800"></td>
                  <td className="p-2 border border-slate-800"></td>
                  <td className="p-2 border border-slate-800 text-right">{summary.totalGrossWeightKg.toLocaleString()} kg</td>
                  <td className="p-2 border border-slate-800 text-right">{summary.totalCbm.toFixed(3)} CBM</td>
                  <td className="p-2 border border-slate-800 text-right text-emerald-300">
                    {summary.airChargeableWeightKg.toLocaleString()} kg
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Quick Rate Simulator */}
          <div>
            <h3 className="font-bold text-sm text-indigo-300 mb-2 flex items-center gap-2">
              <Calculator className="w-4 h-4" /> 2. 概算運賃シミュレーション
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 bg-slate-950 p-3 rounded-xl border border-slate-850">
              <div>
                <label className="text-[10px] text-slate-400 block">航空運賃 Air Rate ($/kg)</label>
                <input
                  type="number"
                  step="0.1"
                  value={airRatePerKg}
                  onChange={(e) => setAirRatePerKg(parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-900 border border-slate-800 rounded p-1 text-xs font-mono text-white"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 block">燃油サーチャージ FSC ($/kg)</label>
                <input
                  type="number"
                  step="0.1"
                  value={fuelSurchargePerKg}
                  onChange={(e) => setFuelSurchargePerKg(parseFloat(e.target.value) || 0)}
                  className="w-full bg-slate-900 border border-slate-800 rounded p-1 text-xs font-mono text-white"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 block">為替レート (JPY/USD)</label>
                <input
                  type="number"
                  step="0.5"
                  value={exchangeRate}
                  onChange={(e) => setExchangeRate(parseFloat(e.target.value) || 1)}
                  className="w-full bg-slate-900 border border-slate-800 rounded p-1 text-xs font-mono text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
              <div className="bg-gradient-to-br from-indigo-950 to-slate-900 border border-indigo-500/30 p-4 rounded-xl">
                <div className="flex items-center justify-between text-indigo-300 font-bold mb-1">
                  <span className="flex items-center gap-1.5"><Plane className="w-4 h-4" /> 航空運賃 (Air Freight)</span>
                  <span className="text-xs bg-indigo-500/20 px-2 py-0.5 rounded font-mono">CW: {summary.airChargeableWeightKg} kg</span>
                </div>
                <div className="text-xl font-extrabold text-white font-mono mt-1">
                  ${estimatedAirFreightUsd.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  <span className="text-xs text-slate-400 ml-2 font-sans">
                    (約 ¥{Math.round(estimatedAirFreightJpy).toLocaleString()})
                  </span>
                </div>
              </div>

              <div className="bg-gradient-to-br from-blue-950 to-slate-900 border border-blue-500/30 p-4 rounded-xl">
                <div className="flex items-center justify-between text-blue-300 font-bold mb-1">
                  <span className="flex items-center gap-1.5"><Ship className="w-4 h-4" /> 海上LCL運賃 (Ocean LCL)</span>
                  <span className="text-xs bg-blue-500/20 px-2 py-0.5 rounded font-mono">R/T: {summary.oceanRevenueTon}</span>
                </div>
                <div className="text-xl font-extrabold text-white font-mono mt-1">
                  ${estimatedOceanFreightUsd.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  <span className="text-xs text-slate-400 ml-2 font-sans">
                    (約 ¥{Math.round(estimatedOceanFreightJpy).toLocaleString()})
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Forwarder Recommendations */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-850">
            <h3 className="font-bold text-sm text-slate-200 mb-2">3. フォワーダープロ判定 & コンテナアドバイス</h3>
            <p className="text-xs text-slate-300 mb-1 font-semibold">{summary.containerAdvice.description}</p>
            <ul className="list-disc list-inside space-y-1 text-slate-400 text-[11px]">
              {summary.containerAdvice.notes.map((n, i) => (
                <li key={i}>{n}</li>
              ))}
            </ul>
          </div>

        </div>

        {/* Modal Footer Actions */}
        <div className="p-4 bg-slate-925 border-t border-slate-800 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl transition-all"
          >
            閉じる
          </button>

          <button
            onClick={handlePrint}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs px-6 py-2.5 rounded-xl shadow-lg shadow-indigo-600/30 transition-all"
          >
            <Printer className="w-4 h-4" />
            <span>印刷 / PDFで保存</span>
          </button>
        </div>

      </div>
    </div>
  );
};
