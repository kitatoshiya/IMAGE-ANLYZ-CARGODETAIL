import React from 'react';
import { Sliders, Settings2, Plane, Ruler, Wand2, ShieldAlert } from 'lucide-react';
import { PreprocessOptions, AirFactorType } from '../types';

interface PreprocessingBarProps {
  options: PreprocessOptions;
  onOptionsChange: (opts: PreprocessOptions) => void;
}

export const PreprocessingBar: React.FC<PreprocessingBarProps> = ({ options, onOptionsChange }) => {
  const updateOption = <K extends keyof PreprocessOptions>(key: K, value: PreprocessOptions[K]) => {
    onOptionsChange({ ...options, [key]: value });
  };

  return (
    <div className="bg-slate-900/80 border border-slate-800/80 rounded-2xl p-4 shadow-md mb-6">
      <div className="flex items-center gap-2 mb-3 text-xs font-bold uppercase tracking-wider text-indigo-400 border-b border-slate-800 pb-2">
        <Settings2 className="w-4 h-4" />
        <span>OCR画像前処理 & フォワーダー換算ルール設定</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        
        {/* Control 1: High Contrast & Binarization */}
        <div className="bg-slate-950 border border-slate-850 rounded-xl p-3 space-y-2">
          <div className="flex items-center justify-between font-semibold text-slate-300">
            <span className="flex items-center gap-1.5">
              <Wand2 className="w-3.5 h-3.5 text-indigo-400" /> コントラスト強化
            </span>
            <span className="text-mono text-indigo-400 font-bold">{options.contrast}%</span>
          </div>
          <input
            type="range"
            min="0"
            max="100"
            value={options.contrast}
            onChange={(e) => updateOption('contrast', parseInt(e.target.value, 10))}
            className="w-full accent-indigo-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
          />
          <div className="flex items-center gap-3 pt-1">
            <label className="flex items-center gap-1.5 text-[11px] text-slate-400 cursor-pointer">
              <input
                type="checkbox"
                checked={options.grayscale}
                onChange={(e) => updateOption('grayscale', e.target.checked)}
                className="rounded border-slate-700 accent-indigo-600"
              />
              グレースケール
            </label>
            <label className="flex items-center gap-1.5 text-[11px] text-slate-400 cursor-pointer">
              <input
                type="checkbox"
                checked={options.binarize}
                onChange={(e) => updateOption('binarize', e.target.checked)}
                className="rounded border-slate-700 accent-indigo-600"
              />
              白黒二値化
            </label>
          </div>
        </div>

        {/* Control 2: Auto Convert mm -> cm */}
        <div className="bg-slate-950 border border-slate-850 rounded-xl p-3 space-y-2">
          <div className="flex items-center justify-between font-semibold text-slate-300">
            <span className="flex items-center gap-1.5">
              <Ruler className="w-3.5 h-3.5 text-blue-400" /> mm ➔ cm 自動補正
            </span>
            <span className="text-[10px] bg-blue-950 text-blue-400 px-1.5 py-0.5 rounded font-mono">
              &gt; 300 補正
            </span>
          </div>
          <label className="flex items-center gap-2 text-slate-300 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={options.autoConvertMmToCm}
              onChange={(e) => updateOption('autoConvertMmToCm', e.target.checked)}
              className="rounded border-slate-700 accent-indigo-600 w-4 h-4"
            />
            <span>300以上の数値をmmと判定しcm変換</span>
          </label>
          <p className="text-[11px] text-slate-400">
            例: 1200x1000x1600 ➔ 120x100x160 cm に全自動スケーリング
          </p>
        </div>

        {/* Control 3: Oversize Limit Settings */}
        <div className="bg-slate-950 border border-slate-850 rounded-xl p-3 space-y-2">
          <div className="flex items-center justify-between font-semibold text-slate-300">
            <span className="flex items-center gap-1.5 text-rose-300">
              <ShieldAlert className="w-3.5 h-3.5 text-rose-400" /> オーバーサイズ判定設定
            </span>
            <span className="text-[10px] bg-rose-950/80 text-rose-300 px-1.5 py-0.5 rounded font-mono border border-rose-800">
              警告色表示
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1 pt-1">
            <div>
              <span className="text-[10px] text-slate-400 block">縦 L (cm)</span>
              <input
                type="number"
                value={options.maxLengthCm}
                onChange={(e) => updateOption('maxLengthCm', parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-900 border border-slate-800 rounded px-1.5 py-0.5 text-xs text-center font-mono text-slate-200 focus:border-rose-500 focus:outline-none"
              />
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block">横 W (cm)</span>
              <input
                type="number"
                value={options.maxWidthCm}
                onChange={(e) => updateOption('maxWidthCm', parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-900 border border-slate-800 rounded px-1.5 py-0.5 text-xs text-center font-mono text-slate-200 focus:border-rose-500 focus:outline-none"
              />
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block">高さ H (cm)</span>
              <input
                type="number"
                value={options.maxHeightCm}
                onChange={(e) => updateOption('maxHeightCm', parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-900 border border-slate-800 rounded px-1.5 py-0.5 text-xs text-center font-mono text-slate-200 focus:border-rose-500 focus:outline-none"
              />
            </div>
          </div>
          <p className="text-[10px] text-slate-500">
            このサイズを超過する行を赤色で強調表示します。
          </p>
        </div>

        {/* Control 4: Air Freight Factor Ratio */}
        <div className="bg-slate-950 border border-slate-850 rounded-xl p-3 space-y-2">
          <div className="flex items-center justify-between font-semibold text-slate-300">
            <span className="flex items-center gap-1.5">
              <Plane className="w-3.5 h-3.5 text-indigo-400" /> 航空容積重量 換算係数
            </span>
          </div>
          <select
            value={options.airFactor}
            onChange={(e) => updateOption('airFactor', e.target.value as AirFactorType)}
            className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2 py-1.5 text-xs text-slate-200 font-mono font-semibold"
          >
            <option value="6000">IATA標準 1:6000 (1 CBM = 166.67 kg)</option>
            <option value="5000">クーリエ/宅配 1:5000 (1 CBM = 200 kg)</option>
            <option value="167">フラット 1:167 (1 CBM = 167 kg)</option>
          </select>
          <p className="text-[11px] text-slate-400">
            一般的な国際航空貨物見積もりでは IATA 1:6000 を使用します。
          </p>
        </div>

      </div>
    </div>
  );
};
