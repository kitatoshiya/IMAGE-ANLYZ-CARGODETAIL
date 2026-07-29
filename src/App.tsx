import React, { useState, useEffect, useMemo } from 'react';
import Tesseract from 'tesseract.js';
import { CheckCircle, AlertCircle, Copy, FileSpreadsheet, Ship, Plane } from 'lucide-react';

import { CargoItem, PreprocessOptions, ParsedLineResult } from './types';
import { calculateForwardingSummary, calculateItemMetrics } from './utils/forwarderMath';
import { parseRawText } from './utils/ocrParser';
import { exportToStyledExcel } from './utils/excelExporter';

import { Header } from './components/Header';
import { DropzoneArea } from './components/DropzoneArea';
import { PreprocessingBar } from './components/PreprocessingBar';
import { CargoGrid } from './components/CargoGrid';
import { SummaryCards } from './components/SummaryCards';
import { DebugInspector } from './components/DebugInspector';
import { QuotationModal } from './components/QuotationModal';

export default function App() {
  // Preprocessing and OCR options
  const [options, setOptions] = useState<PreprocessOptions>({
    contrast: 0, // 起動時の初期値 0%
    brightness: 0,
    grayscale: false,
    binarize: false,
    binarizeThreshold: 140,
    deskew: false,
    maxLengthCm: 140, // デフォルト 140cm
    maxWidthCm: 140,  // デフォルト 140cm
    maxHeightCm: 160, // デフォルト 160cm
    autoConvertMmToCm: true,
    airFactor: '6000',
  });

  // Import mode state: 'replace' (新規登録) or 'append' (追加登録)
  const [importMode, setImportMode] = useState<'replace' | 'append'>('replace');

  // Grid & OCR State
  const [items, setItems] = useState<CargoItem[]>([]);
  const [rawOcrText, setRawOcrText] = useState<string>('');
  const [parsedLines, setParsedLines] = useState<ParsedLineResult[]>([]);

  // OCR Execution State
  const [ocrStatus, setOcrStatus] = useState<'idle' | 'preprocessing' | 'ocr_running' | 'completed' | 'error'>('idle');
  const [ocrProgress, setOcrProgress] = useState<number>(0);

  // Modal & Toast States
  const [isQuotationOpen, setIsQuotationOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Helper to apply newly parsed cargo items based on import mode (replace vs append)
  const applyParsedItems = (extractedItems: CargoItem[], mode: 'replace' | 'append') => {
    if (mode === 'replace') {
      setItems(extractedItems);
    } else {
      setItems((prev) => {
        const baseIndex = prev.length;
        const appended = extractedItems.map((item, idx) => ({
          ...item,
          id: `cargo-${Date.now()}-${idx}-${Math.random().toString(36).substring(2, 6)}`,
          itemNo: item.itemNo && isNaN(Number(item.itemNo)) ? item.itemNo : `${baseIndex + idx + 1}`,
        }));
        return [...prev, ...appended];
      });
    }
  };

  // Global Forwarding Summary Metrics
  const summary = useMemo(() => {
    return calculateForwardingSummary(items);
  }, [items]);

  // Recalculate item metrics whenever airFactor option changes
  useEffect(() => {
    setItems((prevItems) =>
      prevItems.map((item) => {
        const metrics = calculateItemMetrics(
          item.qty,
          item.unitWeightKg,
          item.totalWeightKg,
          item.lengthCm,
          item.widthCm,
          item.heightCm,
          options.airFactor
        );
        return {
          ...item,
          airVolumeWeightKg: metrics.airVolumeWeightKg,
          chargeableWeightKg: metrics.chargeableWeightKg,
          warnings: metrics.warnings,
        };
      })
    );
  }, [options.airFactor]);

  // Process image using Gemini Multimodal AI API or local Tesseract OCR fallback
  const handleProcessImage = async (dataUrl: string) => {
    setOcrStatus('ocr_running');
    setOcrProgress(10);

    // 1. Try Gemini Server Multimodal AI Parse first if API Key is available
    try {
      setOcrProgress(30);
      const res = await fetch('/api/parse-cargo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: dataUrl }),
      });
      const apiData = await res.json();

      if (apiData.success && apiData.isGemini && Array.isArray(apiData.items) && apiData.items.length > 0) {
        setOcrProgress(90);
        const geminiCargoItems: CargoItem[] = apiData.items.map((g: any, index: number) => {
          const qty = Math.max(1, Math.round(Number(g.qty) || 1));
          const totalWeight = Number(g.totalWeightKg) || 0;
          const unitWeight = Number(g.unitWeightKg) || (qty > 0 ? Math.round((totalWeight / qty) * 100) / 100 : 0);
          const l = Number(g.lengthCm) || 0;
          const w = Number(g.widthCm) || 0;
          const h = Number(g.heightCm) || 0;

          const metrics = calculateItemMetrics(qty, unitWeight, totalWeight, l, w, h, options.airFactor);

          return {
            id: `cargo-gemini-${Date.now()}-${index}`,
            itemNo: g.itemNo || `${index + 1}`,
            description: g.description || `貨物明細 ${index + 1}`,
            qty,
            unitWeightKg: unitWeight,
            totalWeightKg: metrics.calcTotalWeightKg,
            lengthCm: l,
            widthCm: w,
            heightCm: h,
            unitCbm: metrics.unitCbm,
            totalCbm: metrics.totalCbm,
            airVolumeWeightKg: metrics.airVolumeWeightKg,
            chargeableWeightKg: metrics.chargeableWeightKg,
            remarks: g.remarks || 'Gemini 3.6 Flash 超高精度AI抽出',
            warnings: metrics.warnings,
          };
        });

        applyParsedItems(geminiCargoItems, importMode);
        setOcrStatus('completed');
        setOcrProgress(100);
        const modeText = importMode === 'replace' ? '新規登録 (置換)' : '追加登録';
        showToast(`✨ Gemini AI (超高精度) 解析完了 (${modeText}): ${geminiCargoItems.length}件の明細を精密反映しました！`);
        return;
      }
    } catch (geminiErr) {
      console.warn('Gemini API parse bypassed, falling back to local Tesseract OCR:', geminiErr);
    }

    // 2. Fallback to Local Tesseract OCR
    try {
      setOcrProgress(40);
      const result = await Tesseract.recognize(dataUrl, 'eng', {
        logger: (m) => {
          if (m.status === 'recognizing text') {
            setOcrProgress(40 + Math.round(m.progress * 50));
          }
        },
        tessedit_char_whitelist: '0123456789.xX*×,/ -ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz#():%',
      } as any);

      const textLines = (result.data as any)?.lines?.map((l: any) => l.text).filter(Boolean) || [];
      const text = textLines.length > 0 ? textLines.join('\n') : result.data.text;
      setRawOcrText(text);

      const parsed = parseRawText(text, options);
      if (parsed.items.length > 0) {
        applyParsedItems(parsed.items, importMode);
        setParsedLines(parsed.parsedLines);
        setOcrStatus('completed');
        setOcrProgress(100);
        const modeText = importMode === 'replace' ? '新規登録 (置換)' : '追加登録';
        showToast(`ローカルOCR解析完了 (${modeText}): ${parsed.items.length}件の明細を反映しました。※より高精度な解析にはGemini API Keyの連携が推奨されます。`);
      } else {
        setParsedLines(parsed.parsedLines);
        setOcrStatus('completed');
        setOcrProgress(100);
        showToast('画像から明細データを自動判定できませんでした。直入力またはテキストパースをお試しください。');
      }
    } catch (err) {
      console.error('OCR Error:', err);
      setOcrStatus('error');
      showToast('OCR処理中にエラーが発生しました。別の画像を試してください。');
    }
  };

  // Process raw pasted text
  const handleProcessRawText = (text: string) => {
    setRawOcrText(text);
    const parsed = parseRawText(text, options);
    if (parsed.items.length > 0) {
      applyParsedItems(parsed.items, importMode);
      setParsedLines(parsed.parsedLines);
      const modeText = importMode === 'replace' ? '新規登録 (置換)' : '追加登録';
      showToast(`テキスト解析完了 (${modeText}): ${parsed.items.length}件の明細を反映しました。`);
    } else {
      showToast('テキストから明細パターンを検出できませんでした。');
    }
  };

  // Item Handlers
  const handleUpdateItem = (updatedItem: CargoItem) => {
    setItems((prev) => prev.map((item) => (item.id === updatedItem.id ? updatedItem : item)));
  };

  const handleDeleteItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleDuplicateItem = (id: string) => {
    const target = items.find((item) => item.id === id);
    if (!target) return;
    const duplicated: CargoItem = {
      ...target,
      id: `cargo-dup-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      itemNo: `${target.itemNo}-コピー`,
    };
    const index = items.findIndex((i) => i.id === id);
    const newItems = [...items];
    newItems.splice(index + 1, 0, duplicated);
    setItems(newItems);
  };

  const handleAddRowBelow = (id: string) => {
    const newRow: CargoItem = {
      id: `cargo-new-${Date.now()}`,
      itemNo: `${items.length + 1}`,
      description: '新規貨物明細',
      qty: 1,
      unit: 'CTN',
      unitWeightKg: 10,
      totalWeightKg: 10,
      lengthCm: 50,
      widthCm: 40,
      heightCm: 30,
      unitCbm: 0.06,
      totalCbm: 0.06,
      airVolumeWeightKg: 10,
      chargeableWeightKg: 10,
      warnings: [],
    };
    const index = items.findIndex((i) => i.id === id);
    const newItems = [...items];
    newItems.splice(index + 1, 0, newRow);
    setItems(newItems);
  };

  const handleAddBlankRow = () => {
    const metrics = calculateItemMetrics(1, 15, null, 60, 40, 40, options.airFactor);
    const newRow: CargoItem = {
      id: `cargo-blank-${Date.now()}`,
      itemNo: `${items.length + 1}`,
      description: '新規カートン明細',
      qty: 1,
      unit: 'CTN',
      unitWeightKg: 15,
      totalWeightKg: 15,
      lengthCm: 60,
      widthCm: 40,
      heightCm: 40,
      unitCbm: metrics.unitCbm,
      totalCbm: metrics.totalCbm,
      airVolumeWeightKg: metrics.airVolumeWeightKg,
      chargeableWeightKg: metrics.chargeableWeightKg,
      warnings: metrics.warnings,
    };
    setItems([...items, newRow]);
  };

  const handleMoveItem = (id: string, direction: 'up' | 'down') => {
    const index = items.findIndex((i) => i.id === id);
    if (index === -1) return;
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= items.length) return;

    const newItems = [...items];
    const [moved] = newItems.splice(index, 1);
    newItems.splice(newIndex, 0, moved);
    setItems(newItems);
  };

  const handleBulkDelete = (ids: string[]) => {
    setItems((prev) => prev.filter((item) => !ids.includes(item.id)));
    showToast(`${ids.length}件の行を削除しました。`);
  };

  const handleBulkScaleDimensions = (ids: string[], factor: number) => {
    setItems((prev) =>
      prev.map((item) => {
        if (!ids.includes(item.id)) return item;
        const newL = Math.round(item.lengthCm * factor * 10) / 10;
        const newW = Math.round(item.widthCm * factor * 10) / 10;
        const newH = Math.round(item.heightCm * factor * 10) / 10;

        const metrics = calculateItemMetrics(
          item.qty,
          item.unitWeightKg,
          item.totalWeightKg,
          newL,
          newW,
          newH,
          options.airFactor
        );

        return {
          ...item,
          lengthCm: newL,
          widthCm: newW,
          heightCm: newH,
          unitCbm: metrics.unitCbm,
          totalCbm: metrics.totalCbm,
          airVolumeWeightKg: metrics.airVolumeWeightKg,
          chargeableWeightKg: metrics.chargeableWeightKg,
          warnings: metrics.warnings,
        };
      })
    );
    showToast(`選択した${ids.length}件の寸法を ×${factor} に拡張しました。`);
  };

  // Copy TSV to Clipboard (1-click Excel paste)
  const handleCopyTsv = () => {
    if (items.length === 0) return;

    const headers = [
      'No',
      'Description',
      'Qty',
      'Unit',
      'Unit_GW_kg',
      'Total_GW_kg',
      'Length_cm',
      'Width_cm',
      'Height_cm',
      'Unit_CBM',
      'Total_CBM',
      'Air_Vol_Wt_kg',
      'Chargeable_Wt_kg',
    ];

    const rows = items.map((item) => [
      item.itemNo,
      item.description,
      item.qty,
      item.unit,
      item.unitWeightKg,
      item.totalWeightKg,
      item.lengthCm,
      item.widthCm,
      item.heightCm,
      item.unitCbm,
      item.totalCbm,
      item.airVolumeWeightKg,
      item.chargeableWeightKg,
    ]);

    const tsvContent = [headers.join('\t'), ...rows.map((r) => r.join('\t'))].join('\n');
    navigator.clipboard.writeText(tsvContent);
    showToast('Excel貼り付け用 TSV形式でクリップボードにコピーしました！ (Ctrl+Vでそのまま貼り付けできます)');
  };

  // Export to formatted XLSX file
  const handleExportExcel = async () => {
    if (items.length === 0) return;

    try {
      await exportToStyledExcel(items, summary);
      showToast('デザイン済Excelファイル (.xlsx) を出力しました。');
    } catch (err) {
      console.error('Export Excel error:', err);
      showToast('Excel出力中にエラーが発生しました。');
    }
  };

  const handleClearAll = () => {
    if (window.confirm('すべての貨物明細データを消去しますか？')) {
      setItems([]);
      setRawOcrText('');
      setParsedLines([]);
      showToast('明細をクリアしました。');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-indigo-500 selection:text-white">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-16 right-4 z-50 bg-indigo-900 border border-indigo-500/50 text-white px-4 py-2.5 rounded-xl shadow-2xl text-xs font-semibold flex items-center gap-2 animate-bounce">
          <CheckCircle className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Navigation Header */}
      <Header
        itemCount={items.length}
        ocrStatus={ocrStatus}
        ocrProgress={ocrProgress}
        onCopyTsv={handleCopyTsv}
        onExportExcel={handleExportExcel}
        onOpenQuotation={() => setIsQuotationOpen(true)}
        onClearAll={handleClearAll}
      />

      {/* Main App Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 space-y-6">
        
        {/* KPI Dashboard Summary Cards */}
        <SummaryCards summary={summary} />

        {/* Input Dropzone Area & Preview */}
        <DropzoneArea
          onProcessImage={handleProcessImage}
          onProcessRawText={handleProcessRawText}
          options={options}
          onOptionsChange={setOptions}
          ocrStatus={ocrStatus}
          ocrProgress={ocrProgress}
          importMode={importMode}
          onImportModeChange={setImportMode}
        />

        {/* Preprocessing Options Control Bar */}
        <PreprocessingBar options={options} onOptionsChange={setOptions} />

        {/* Interactive Data Grid */}
        <CargoGrid
          items={items}
          onUpdateItem={handleUpdateItem}
          onDeleteItem={handleDeleteItem}
          onDuplicateItem={handleDuplicateItem}
          onAddRowBelow={handleAddRowBelow}
          onMoveItem={handleMoveItem}
          onAddBlankRow={handleAddBlankRow}
          onBulkDelete={handleBulkDelete}
          onBulkScaleDimensions={handleBulkScaleDimensions}
          airFactor={options.airFactor}
          options={options}
        />

        {/* Raw Text / OCR Debug Drawer Inspector */}
        <DebugInspector rawOcrText={rawOcrText} parsedLines={parsedLines} />

      </main>

      {/* Print / Freight Quotation Modal */}
      <QuotationModal
        isOpen={isQuotationOpen}
        onClose={() => setIsQuotationOpen(false)}
        items={items}
        summary={summary}
      />

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-4 px-6 text-center text-xs text-slate-500">
        <p>CargoExtract AI Grid Pro — International Freight Forwarder Cargo Extractor & Quotation Engine</p>
      </footer>

    </div>
  );
}
