import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  Copy,
  CheckSquare,
  Square,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
} from 'lucide-react';
import { CargoItem, PackagingUnit, AirFactorType, PreprocessOptions } from '../types';
import { calculateItemMetrics } from '../utils/forwarderMath';

interface CargoGridProps {
  items: CargoItem[];
  onUpdateItem: (updatedItem: CargoItem) => void;
  onDeleteItem: (id: string) => void;
  onDuplicateItem: (id: string) => void;
  onAddRowBelow: (id: string) => void;
  onMoveItem: (id: string, direction: 'up' | 'down') => void;
  onAddBlankRow: () => void;
  onBulkDelete: (ids: string[]) => void;
  onBulkScaleDimensions: (ids: string[], scaleFactor: number) => void;
  airFactor: AirFactorType;
  options?: PreprocessOptions;
}

const PACKAGING_UNITS: { code: PackagingUnit; label: string }[] = [
  { code: 'CTN', label: 'CTN (カートン)' },
  { code: 'PLT', label: 'PLT (パレット)' },
  { code: 'CASE', label: 'CASE (強化木箱)' },
  { code: 'CRATE', label: 'CRATE (透かし木箱)' },
  { code: 'PKG', label: 'PKG (一般梱包)' },
  { code: 'BND', label: 'BND (バンドル)' },
  { code: 'BGS', label: 'BGS (袋)' },
  { code: 'DRUM', label: 'DRUM (ドラム)' },
  { code: 'ROLL', label: 'ROLL (ロール)' },
  { code: 'PCS', label: 'PCS (個体)' },
];

export const CargoGrid: React.FC<CargoGridProps> = ({
  items,
  onUpdateItem,
  onDeleteItem,
  onDuplicateItem,
  onAddRowBelow,
  onMoveItem,
  onAddBlankRow,
  onBulkDelete,
  onBulkScaleDimensions,
  airFactor,
  options,
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [scaleInputValue, setScaleInputValue] = useState<string>('1.05');

  const isAllSelected = items.length > 0 && selectedIds.length === items.length;

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(items.map((item) => item.id));
    }
  };

  const toggleSelectRow = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((i) => i !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const handleCellChange = (
    item: CargoItem,
    field: keyof CargoItem,
    value: string | number
  ) => {
    let newQty = field === 'qty' ? Math.max(1, Number(value) || 1) : item.qty;
    let newUnit = field === 'unit' ? (value as PackagingUnit) : item.unit;
    let newUnitWt = field === 'unitWeightKg' ? Number(value) || 0 : item.unitWeightKg;
    let newTotalWt = field === 'totalWeightKg' ? Number(value) || 0 : item.totalWeightKg;

    // If unit weight changed, update total weight automatically
    if (field === 'unitWeightKg') {
      newTotalWt = Math.round(newUnitWt * newQty * 100) / 100;
    }

    let newL = field === 'lengthCm' ? Number(value) || 0 : item.lengthCm;
    let newW = field === 'widthCm' ? Number(value) || 0 : item.widthCm;
    let newH = field === 'heightCm' ? Number(value) || 0 : item.heightCm;

    const metrics = calculateItemMetrics(
      newQty,
      newUnitWt,
      newTotalWt,
      newL,
      newW,
      newH,
      airFactor
    );

    const updated: CargoItem = {
      ...item,
      [field]: value,
      qty: newQty,
      unit: newUnit,
      unitWeightKg: newUnitWt,
      totalWeightKg: metrics.calcTotalWeightKg,
      lengthCm: newL,
      widthCm: newW,
      heightCm: newH,
      unitCbm: metrics.unitCbm,
      totalCbm: metrics.totalCbm,
      airVolumeWeightKg: metrics.airVolumeWeightKg,
      chargeableWeightKg: metrics.chargeableWeightKg,
      warnings: metrics.warnings,
    };

    onUpdateItem(updated);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden mb-6">
      
      {/* Table Action Bar */}
      <div className="p-4 bg-slate-950/80 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="font-bold text-sm text-slate-100 flex items-center gap-2">
            <span>✈️ 航空貨物明細 & 採寸データグリッド</span>
            <span className="text-xs bg-indigo-950 text-indigo-300 font-mono px-2.5 py-0.5 rounded-full border border-indigo-800/60">
              {items.length}件の明細行
            </span>
          </h2>
        </div>

        {/* Selected Rows Bulk Actions */}
        {selectedIds.length > 0 && (
          <div className="flex items-center gap-3 bg-slate-950 border border-indigo-500/40 px-3 py-1.5 rounded-xl text-xs">
            <span className="text-indigo-300 font-mono font-medium">
              選択中: {selectedIds.length}件
            </span>

            {/* Bulk delete */}
            <button
              onClick={() => {
                onBulkDelete(selectedIds);
                setSelectedIds([]);
              }}
              className="flex items-center gap-1 bg-rose-950/80 hover:bg-rose-900 text-rose-300 border border-rose-800/80 px-2.5 py-1 rounded transition-colors font-medium"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>選択行削除</span>
            </button>

            {/* Bulk Scale */}
            <div className="flex items-center gap-1.5 border-l border-slate-800 pl-3">
              <span className="text-slate-400 text-xs">寸法拡張(外寸余白):</span>
              <input
                type="number"
                step="0.01"
                value={scaleInputValue}
                onChange={(e) => setScaleInputValue(e.target.value)}
                className="w-16 bg-slate-900 border border-slate-700 rounded px-1 py-1 text-center text-xs font-mono text-slate-100 focus:outline-none focus:border-indigo-500"
              />
              <button
                onClick={() => {
                  const factor = parseFloat(scaleInputValue) || 1.05;
                  onBulkScaleDimensions(selectedIds, factor);
                }}
                className="bg-indigo-600 hover:bg-indigo-500 text-white px-2.5 py-1 rounded transition-colors text-xs font-semibold shadow-sm"
              >
                倍率一括適用
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Main Responsive Editable Data Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse min-w-[1200px]">
          <thead>
            <tr className="bg-slate-950 text-slate-400 font-semibold border-b border-slate-800 text-[11px] tracking-wider uppercase font-mono">
              <th className="p-3 w-10 text-center">
                <button onClick={toggleSelectAll} className="text-slate-400 hover:text-white">
                  {isAllSelected ? (
                    <CheckSquare className="w-4 h-4 text-indigo-400" />
                  ) : (
                    <Square className="w-4 h-4" />
                  )}
                </button>
              </th>
              <th className="p-3 w-12 text-center">#</th>
              <th className="p-3 min-w-[110px] text-center">個数 (QTY)</th>
              <th className="p-3 min-w-[130px] text-center">梱包単位</th>
              <th className="p-3 min-w-[130px] text-right">単体GW (kg)</th>
              <th className="p-3 min-w-[140px] text-right">総重量 (KG)</th>
              <th className="p-3 min-w-[110px] text-center">L (cm)</th>
              <th className="p-3 min-w-[110px] text-center">W (cm)</th>
              <th className="p-3 min-w-[110px] text-center">H (cm)</th>
              <th className="p-3 min-w-[120px] text-right">単体CBM</th>
              <th className="p-3 min-w-[120px] text-center">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60 font-mono text-slate-200">
            {items.length === 0 ? (
              <tr>
                <td colSpan={11} className="p-12 text-center text-slate-500 font-sans">
                  明細データがありません。上のドロップゾーンから画像をアップロードするか、手動で追加してください。
                </td>
              </tr>
            ) : (
              items.map((item, index) => {
                const isSelected = selectedIds.includes(item.id);

                const maxL = options?.maxLengthCm ?? 140;
                const maxW = options?.maxWidthCm ?? 140;
                const maxH = options?.maxHeightCm ?? 160;

                const isLOver = item.lengthCm > maxL;
                const isWOver = item.widthCm > maxW;
                const isHOver = item.heightCm > maxH;
                const isOversize = isLOver || isWOver || isHOver;

                return (
                  <tr
                    key={item.id}
                    className={`transition-colors ${
                      isOversize
                        ? 'bg-rose-950/60 border-l-4 border-l-rose-500 text-rose-100 hover:bg-rose-900/70'
                        : isSelected
                        ? 'bg-indigo-950/30 hover:bg-slate-800/50'
                        : index % 2 === 0
                        ? 'bg-slate-900/40 hover:bg-slate-800/50'
                        : 'bg-slate-950/20 hover:bg-slate-800/50'
                    }`}
                  >
                    {/* Checkbox */}
                    <td className="p-3 text-center">
                      <button onClick={() => toggleSelectRow(item.id)} className="text-slate-400 hover:text-white">
                        {isSelected ? (
                          <CheckSquare className="w-4 h-4 text-indigo-400" />
                        ) : (
                          <Square className="w-4 h-4" />
                        )}
                      </button>
                    </td>

                    {/* Item No */}
                    <td className="p-3 text-center font-semibold">
                      <div className="flex items-center justify-center gap-1">
                        <span className={isOversize ? 'text-rose-300 font-bold' : 'text-slate-400'}>
                          {item.itemNo || index + 1}
                        </span>
                        {isOversize && (
                          <span
                            title={`オーバーサイズ: L(${item.lengthCm} font>${maxL} / W(${item.widthCm}>${maxW} / H(${item.heightCm}>${maxH})`}
                            className="bg-rose-600 text-white text-[9px] font-bold px-1 rounded inline-flex items-center gap-0.5"
                          >
                            <AlertTriangle className="w-2.5 h-2.5" /> 超過
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Qty (Wide Input) */}
                    <td className="p-2.5 text-center">
                      <input
                        type="number"
                        min="1"
                        value={item.qty}
                        onChange={(e) => handleCellChange(item, 'qty', e.target.value)}
                        className={`w-full min-w-[90px] bg-slate-950 border rounded-lg px-3 py-1.5 text-xs text-center font-bold focus:border-indigo-500 focus:outline-none ${
                          isOversize ? 'border-rose-800 text-rose-100' : 'border-slate-800 text-white'
                        }`}
                      />
                    </td>

                    {/* Packaging Unit */}
                    <td className="p-2.5 text-center">
                      <select
                        value={item.unit}
                        onChange={(e) => handleCellChange(item, 'unit', e.target.value)}
                        className={`w-full min-w-[110px] bg-slate-950 border rounded-lg px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none ${
                          isOversize ? 'border-rose-800 text-rose-100' : 'border-slate-800 text-slate-200'
                        }`}
                      >
                        {PACKAGING_UNITS.map((u) => (
                          <option key={u.code} value={u.code}>
                            {u.code}
                          </option>
                        ))}
                      </select>
                    </td>

                    {/* Unit GW (Wide Input) */}
                    <td className="p-2.5 text-right">
                      <input
                        type="number"
                        step="0.1"
                        value={item.unitWeightKg || ''}
                        onChange={(e) => handleCellChange(item, 'unitWeightKg', e.target.value)}
                        placeholder="0.0"
                        className={`w-full min-w-[110px] bg-slate-950 border rounded-lg px-3 py-1.5 text-xs text-right focus:border-indigo-500 focus:outline-none ${
                          isOversize ? 'border-rose-800 text-rose-100' : 'border-slate-800 text-slate-200'
                        }`}
                      />
                    </td>

                    {/* Total GW (Wide Input) */}
                    <td className="p-2.5 text-right">
                      <input
                        type="number"
                        step="0.1"
                        value={item.totalWeightKg || ''}
                        onChange={(e) => handleCellChange(item, 'totalWeightKg', e.target.value)}
                        placeholder="0.0"
                        className={`w-full min-w-[120px] bg-slate-950 border rounded-lg px-3 py-1.5 text-xs text-right font-bold focus:border-indigo-500 focus:outline-none ${
                          isOversize ? 'border-rose-800 text-rose-200' : 'border-slate-800 text-amber-300'
                        }`}
                      />
                    </td>

                    {/* L (cm) (Wide Input) */}
                    <td className="p-2.5 text-center">
                      <input
                        type="number"
                        step="0.1"
                        value={item.lengthCm || ''}
                        onChange={(e) => handleCellChange(item, 'lengthCm', e.target.value)}
                        placeholder="0.0"
                        className={`w-full min-w-[95px] bg-slate-950 border rounded-lg px-2.5 py-1.5 text-xs text-center font-mono focus:outline-none ${
                          isLOver
                            ? 'border-rose-500 text-rose-300 font-extrabold bg-rose-950/80 ring-1 ring-rose-500'
                            : isOversize
                            ? 'border-rose-800 text-rose-200'
                            : 'border-slate-800 text-indigo-200 focus:border-indigo-500'
                        }`}
                      />
                    </td>

                    {/* W (cm) (Wide Input) */}
                    <td className="p-2.5 text-center">
                      <input
                        type="number"
                        step="0.1"
                        value={item.widthCm || ''}
                        onChange={(e) => handleCellChange(item, 'widthCm', e.target.value)}
                        placeholder="0.0"
                        className={`w-full min-w-[95px] bg-slate-950 border rounded-lg px-2.5 py-1.5 text-xs text-center font-mono focus:outline-none ${
                          isWOver
                            ? 'border-rose-500 text-rose-300 font-extrabold bg-rose-950/80 ring-1 ring-rose-500'
                            : isOversize
                            ? 'border-rose-800 text-rose-200'
                            : 'border-slate-800 text-indigo-200 focus:border-indigo-500'
                        }`}
                      />
                    </td>

                    {/* H (cm) (Wide Input) */}
                    <td className="p-2.5 text-center">
                      <input
                        type="number"
                        step="0.1"
                        value={item.heightCm || ''}
                        onChange={(e) => handleCellChange(item, 'heightCm', e.target.value)}
                        placeholder="0.0"
                        className={`w-full min-w-[95px] bg-slate-950 border rounded-lg px-2.5 py-1.5 text-xs text-center font-mono focus:outline-none ${
                          isHOver
                            ? 'border-rose-500 text-rose-300 font-extrabold bg-rose-950/80 ring-1 ring-rose-500'
                            : isOversize
                            ? 'border-rose-800 text-rose-200'
                            : 'border-slate-800 text-indigo-200 focus:border-indigo-500'
                        }`}
                      />
                    </td>

                    {/* Unit CBM */}
                    <td className="p-3 text-right text-slate-400 font-mono">
                      {item.unitCbm.toFixed(4)}
                    </td>

                    {/* Actions */}
                    <td className="p-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => onDuplicateItem(item.id)}
                          className="p-1.5 text-slate-400 hover:text-indigo-400 hover:bg-slate-800 rounded transition-colors"
                          title="行を複製"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onAddRowBelow(item.id)}
                          className="p-1.5 text-slate-400 hover:text-emerald-400 hover:bg-slate-800 rounded transition-colors"
                          title="下に行を挿入"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onMoveItem(item.id, 'up')}
                          disabled={index === 0}
                          className="p-1.5 text-slate-400 hover:text-slate-200 disabled:opacity-30 rounded"
                          title="上に移動"
                        >
                          <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onMoveItem(item.id, 'down')}
                          disabled={index === items.length - 1}
                          className="p-1.5 text-slate-400 hover:text-slate-200 disabled:opacity-30 rounded"
                          title="下に移動"
                        >
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onDeleteItem(item.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded transition-colors"
                          title="削除"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Footer Add Row Control */}
      <div className="p-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between">
        <button
          onClick={onAddBlankRow}
          className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold px-4 py-2 rounded-xl transition-all border border-slate-700 shadow-sm"
        >
          <Plus className="w-4 h-4 text-emerald-400" />
          <span>新規明細行を追加</span>
        </button>

        <span className="text-xs text-slate-500 font-mono">
          航空貨物計算式: 容積重量 (kg) = Total CBM × (1,000,000 / {airFactor}) | Chargeable Wt = MAX(総実重量, 航空容積重量)
        </span>
      </div>

    </div>
  );
};
