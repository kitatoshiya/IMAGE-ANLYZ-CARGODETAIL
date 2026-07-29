import React from 'react';
import { Plane, Copy, FileSpreadsheet, Printer, Cpu } from 'lucide-react';

interface HeaderProps {
  itemCount: number;
  ocrStatus: 'idle' | 'preprocessing' | 'ocr_running' | 'completed' | 'error';
  ocrProgress: number;
  onCopyTsv: () => void;
  onExportExcel: () => void;
  onOpenQuotation: () => void;
  onClearAll: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  itemCount,
  ocrStatus,
  ocrProgress,
  onCopyTsv,
  onExportExcel,
  onOpenQuotation,
  onClearAll,
}) => {
  return (
    <header className="border-b border-slate-800 bg-slate-900 sticky top-0 z-30 px-6 py-4">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
        
        {/* Brand & Subtitle */}
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-indigo-600 flex items-center justify-center rounded-lg shadow-lg shadow-indigo-500/20">
            <Plane className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white">
              CargoExtract <span className="text-indigo-400">AI Grid Pro</span>
            </h1>
            <p className="text-xs text-slate-400 font-medium uppercase tracking-widest">
              International Air Cargo Forwarding Solutions v4.2
            </p>
          </div>
        </div>

        {/* Status Indicators & Action Toolbar */}
        <div className="flex items-center flex-wrap gap-3">
          
          {/* OCR Engine Status Badge */}
          <div className="flex items-center space-x-2 bg-slate-800 px-3 py-1.5 rounded-full border border-slate-700">
            <Cpu className="w-3.5 h-3.5 text-indigo-400" />
            <span className="text-[11px] font-mono text-slate-300">
              {ocrStatus === 'idle' && 'AI Engine: READY'}
              {ocrStatus === 'preprocessing' && '前処理実行中...'}
              {ocrStatus === 'ocr_running' && `解析中 (${ocrProgress}%)`}
              {ocrStatus === 'completed' && `解析完了 (${itemCount}件)`}
              {ocrStatus === 'error' && 'ERROR'}
            </span>
            <div className={`w-2 h-2 rounded-full ${ocrStatus === 'ocr_running' ? 'bg-indigo-400 animate-ping' : 'bg-emerald-500 animate-pulse'}`}></div>
          </div>

          {/* TSV Copy button (1-click Excel paste) */}
          <button
            onClick={onCopyTsv}
            disabled={itemCount === 0}
            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 rounded border border-slate-700 transition-colors flex items-center gap-1.5 disabled:opacity-40"
          >
            <Copy className="w-3.5 h-3.5 text-blue-400" />
            <span>TSVコピー</span>
          </button>

          {/* Export Excel XLSX */}
          <button
            onClick={onExportExcel}
            disabled={itemCount === 0}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white rounded shadow-lg shadow-indigo-500/20 transition-all flex items-center gap-1.5 disabled:opacity-40"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Excel出力 (.xlsx)</span>
          </button>

          {/* Quotation Sheet Modal */}
          <button
            onClick={onOpenQuotation}
            disabled={itemCount === 0}
            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 rounded border border-slate-700 transition-colors flex items-center gap-1.5 disabled:opacity-40"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>見積作成</span>
          </button>

          {/* Clear button */}
          <button
            onClick={onClearAll}
            disabled={itemCount === 0}
            className="px-3 py-2 bg-slate-800 hover:bg-rose-950/60 text-xs font-semibold text-slate-300 hover:text-rose-300 rounded border border-slate-700 hover:border-rose-800 transition-colors disabled:opacity-40"
          >
            データ全削除
          </button>

        </div>
      </div>
    </header>
  );
};
