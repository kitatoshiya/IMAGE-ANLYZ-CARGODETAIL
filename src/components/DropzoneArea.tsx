import React, { useState, useRef, useEffect } from 'react';
import { Upload, Clipboard, FileText, Image as ImageIcon, Sliders, Play, RefreshCw, Layers, CheckCircle2, ZoomIn, ZoomOut, RotateCcw, Maximize2, X } from 'lucide-react';
import { PreprocessOptions } from '../types';
import { preprocessImage, loadImageFromFile } from '../utils/imageProcessor';

interface DropzoneAreaProps {
  onProcessImage: (dataUrl: string) => void;
  onProcessRawText: (text: string) => void;
  options: PreprocessOptions;
  onOptionsChange: (opts: PreprocessOptions) => void;
  ocrStatus: 'idle' | 'preprocessing' | 'ocr_running' | 'completed' | 'error';
  ocrProgress: number;
  importMode: 'replace' | 'append';
  onImportModeChange: (mode: 'replace' | 'append') => void;
}

export const DropzoneArea: React.FC<DropzoneAreaProps> = ({
  onProcessImage,
  onProcessRawText,
  options,
  onOptionsChange,
  ocrStatus,
  ocrProgress,
  importMode,
  onImportModeChange,
}) => {
  const [activeTab, setActiveTab] = useState<'image' | 'text'>('image');
  const [pastedText, setPastedText] = useState<string>('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [imagePreviewSrc, setImagePreviewSrc] = useState<string | null>(null);
  const [processedPreviewSrc, setProcessedPreviewSrc] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Zoom States for Image Previews
  const [origZoom, setOrigZoom] = useState<number>(1);
  const [procZoom, setProcZoom] = useState<number>(1);

  // Lightbox Modal State
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  const [lightboxTitle, setLightboxTitle] = useState<string>('');
  const [lightboxZoom, setLightboxZoom] = useState<number>(1);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Global Clipboard Paste Listener (Ctrl + V)
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.type.indexOf('image') !== -1) {
          const file = item.getAsFile();
          if (file) {
            handleFileSelected(file);
            setActiveTab('image');
            e.preventDefault();
            break;
          }
        } else if (item.type === 'text/plain') {
          item.getAsString((text) => {
            if (activeTab === 'text') {
              setPastedText(text);
            }
          });
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [activeTab]);

  const handleFileSelected = async (file: File) => {
    setSelectedFile(file);
    try {
      const img = await loadImageFromFile(file);
      setImagePreviewSrc(img.src);
      // Run canvas pre-processing preview
      const { dataUrl } = await preprocessImage(img, options);
      setProcessedPreviewSrc(dataUrl);
    } catch (err) {
      console.error('Failed to load image file:', err);
    }
  };

  // Re-render processed canvas preview whenever preprocess options change
  useEffect(() => {
    if (imagePreviewSrc) {
      const img = new Image();
      img.onload = async () => {
        const { dataUrl } = await preprocessImage(img, options);
        setProcessedPreviewSrc(dataUrl);
      };
      img.src = imagePreviewSrc;
    }
  }, [options, imagePreviewSrc]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      if (file.type.startsWith('image/')) {
        handleFileSelected(file);
        setActiveTab('image');
      }
    }
  };

  const handleRunOcr = () => {
    if (processedPreviewSrc) {
      onProcessImage(processedPreviewSrc);
    } else if (imagePreviewSrc) {
      onProcessImage(imagePreviewSrc);
    }
  };

  const handleRunTextParse = () => {
    if (pastedText.trim()) {
      onProcessRawText(pastedText);
    }
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl mb-6">
      
      {/* Tab Switcher & Import Mode Selector & Quick Controls */}
      <div className="flex flex-wrap items-center justify-between border-b border-slate-800 pb-3 gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => setActiveTab('image')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'image'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>パッキングリスト画像・OCR (Ctrl+V対応)</span>
            </button>
            <button
              onClick={() => setActiveTab('text')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'text'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>メール・テキスト直接解析</span>
            </button>
          </div>

          {/* Import Mode Radio Group */}
          <div className="flex items-center gap-3 text-xs bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800">
            <span className="text-slate-400 font-semibold flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-indigo-400" /> 一覧反映方式:
            </span>
            <label className="flex items-center gap-1.5 cursor-pointer text-slate-200 hover:text-white font-medium select-none">
              <input
                type="radio"
                name="importMode"
                value="replace"
                checked={importMode === 'replace'}
                onChange={() => onImportModeChange('replace')}
                className="accent-indigo-500 w-3.5 h-3.5"
              />
              <span>新規登録 (上書き)</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer text-slate-200 hover:text-white font-medium select-none">
              <input
                type="radio"
                name="importMode"
                value="append"
                checked={importMode === 'append'}
                onChange={() => onImportModeChange('append')}
                className="accent-indigo-500 w-3.5 h-3.5"
              />
              <span>追加登録 (末尾追加)</span>
            </label>
          </div>
        </div>

        {/* Status Help Tag */}
        <div className="text-[11px] text-slate-400 flex items-center gap-1.5 font-mono">
          <Clipboard className="w-3.5 h-3.5 text-indigo-400" />
          <span>クリップボード画像貼り付け: <kbd className="bg-slate-800 px-1.5 py-0.5 rounded border border-slate-700 text-slate-200">Ctrl + V</kbd></span>
        </div>
      </div>

      {/* Tab 1: Image Dropzone & OCR */}
      {activeTab === 'image' && (
        <div className="mt-4">
          {!imagePreviewSrc ? (
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-3 ${
                isDragging
                  ? 'border-indigo-500 bg-indigo-950/30 text-indigo-300'
                  : 'border-slate-800 hover:border-slate-700 bg-slate-950/50 hover:bg-slate-950/80 text-slate-400'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    handleFileSelected(e.target.files[0]);
                  }
                }}
              />
              <div className="w-12 h-12 rounded-full bg-slate-800/80 flex items-center justify-center text-indigo-400 shadow-inner">
                <Upload className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-200">
                  パッキングリスト画像をドラッグ＆ドロップ、またはファイルを選択
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  スクリーンショットを直接 <kbd className="bg-slate-800 text-indigo-300 px-1.5 py-0.5 rounded">Ctrl + V</kbd> で貼り付け可能 (PNG, JPG, WebP)
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              
              {/* Preview Comparison Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Original Image Box */}
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex flex-col">
                  <div className="flex flex-wrap items-center justify-between mb-2 gap-2">
                    <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5 text-slate-400" /> 元画像
                    </span>

                    {/* Controls */}
                    <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 px-2 py-1 rounded-lg">
                      <button
                        onClick={() => setOrigZoom((z) => Math.max(0.5, z - 0.25))}
                        title="縮小"
                        className="text-slate-400 hover:text-white p-0.5"
                      >
                        <ZoomOut className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-[10px] font-mono text-indigo-300 w-10 text-center select-none font-bold">
                        {Math.round(origZoom * 100)}%
                      </span>
                      <button
                        onClick={() => setOrigZoom((z) => Math.min(5, z + 0.25))}
                        title="拡大"
                        className="text-slate-400 hover:text-white p-0.5"
                      >
                        <ZoomIn className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setOrigZoom(1)}
                        title="リセット (100%)"
                        className="text-slate-400 hover:text-amber-300 p-0.5 ml-0.5"
                      >
                        <RotateCcw className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => {
                          setLightboxSrc(imagePreviewSrc);
                          setLightboxTitle('元画像 (高解像度モーダル表示)');
                          setLightboxZoom(1);
                        }}
                        title="全画面拡大表示"
                        className="text-slate-400 hover:text-indigo-400 p-0.5 ml-0.5 border-l border-slate-800 pl-1"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      onClick={() => {
                        setImagePreviewSrc(null);
                        setProcessedPreviewSrc(null);
                        setSelectedFile(null);
                        setOrigZoom(1);
                        setProcZoom(1);
                      }}
                      className="text-[11px] text-rose-400 hover:underline"
                    >
                      別の画像を選択
                    </button>
                  </div>

                  <div className="h-60 rounded-lg overflow-auto bg-slate-900 border border-slate-850 flex items-center justify-center p-2 relative">
                    {imagePreviewSrc && (
                      <img
                        src={imagePreviewSrc}
                        alt="Original packing list"
                        className="transition-all duration-150 mx-auto my-auto"
                        style={
                          origZoom === 1
                            ? { maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }
                            : { width: `${origZoom * 100}%`, maxWidth: 'none', maxHeight: 'none' }
                        }
                      />
                    )}
                  </div>
                </div>

                {/* Preprocessed Canvas Preview Box */}
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 flex flex-col">
                  <div className="flex flex-wrap items-center justify-between mb-2 gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-indigo-300 flex items-center gap-1.5">
                        <Sliders className="w-3.5 h-3.5 text-indigo-400" /> 前処理フィルタ適用プレビュー
                      </span>
                      <span className="text-[10px] text-emerald-400 bg-emerald-950/60 border border-emerald-800 px-1.5 py-0.5 rounded">
                        OCR調整済み
                      </span>
                    </div>

                    {/* Controls */}
                    <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 px-2 py-1 rounded-lg">
                      <button
                        onClick={() => setProcZoom((z) => Math.max(0.5, z - 0.25))}
                        title="縮小"
                        className="text-slate-400 hover:text-white p-0.5"
                      >
                        <ZoomOut className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-[10px] font-mono text-indigo-300 w-10 text-center select-none font-bold">
                        {Math.round(procZoom * 100)}%
                      </span>
                      <button
                        onClick={() => setProcZoom((z) => Math.min(5, z + 0.25))}
                        title="拡大"
                        className="text-slate-400 hover:text-white p-0.5"
                      >
                        <ZoomIn className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setProcZoom(1)}
                        title="リセット (100%)"
                        className="text-slate-400 hover:text-amber-300 p-0.5 ml-0.5"
                      >
                        <RotateCcw className="w-3 h-3" />
                      </button>
                      {processedPreviewSrc && (
                        <button
                          onClick={() => {
                            setLightboxSrc(processedPreviewSrc);
                            setLightboxTitle('前処理フィルタ適用プレビュー (高解像度モーダル表示)');
                            setLightboxZoom(1);
                          }}
                          title="全画面拡大表示"
                          className="text-slate-400 hover:text-indigo-400 p-0.5 ml-0.5 border-l border-slate-800 pl-1"
                        >
                          <Maximize2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="h-60 rounded-lg overflow-auto bg-slate-900 border border-slate-850 flex items-center justify-center p-2 relative">
                    {processedPreviewSrc ? (
                      <img
                        src={processedPreviewSrc}
                        alt="Preprocessed OCR preview"
                        className="transition-all duration-150 mx-auto my-auto"
                        style={
                          procZoom === 1
                            ? { maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }
                            : { width: `${procZoom * 100}%`, maxWidth: 'none', maxHeight: 'none' }
                        }
                      />
                    ) : (
                      <span className="text-xs text-slate-400">前処理処理中...</span>
                    )}
                  </div>
                </div>

              </div>

              {/* Action Button & Progress Bar */}
              <div className="flex items-center justify-between pt-2">
                <div className="flex-1 mr-4">
                  {ocrStatus === 'ocr_running' && (
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs text-indigo-300 font-mono">
                        <span>Tesseract.js OCR 解析実行中...</span>
                        <span>{ocrProgress}%</span>
                      </div>
                      <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-indigo-500 to-emerald-400 transition-all duration-300"
                          style={{ width: `${ocrProgress}%` }}
                        ></div>
                      </div>
                    </div>
                  )}
                </div>

                <button
                  onClick={handleRunOcr}
                  disabled={ocrStatus === 'ocr_running'}
                  className="flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white font-semibold text-sm px-6 py-2.5 rounded-xl shadow-lg shadow-indigo-600/30 transition-all disabled:opacity-50"
                >
                  <Play className="w-4 h-4 fill-white" />
                  <span>AI/OCRで採寸明細を自動抽出</span>
                </button>
              </div>

            </div>
          )}
        </div>
      )}

      {/* Tab 2: Direct Raw Text Paste */}
      {activeTab === 'text' && (
        <div className="mt-4 space-y-3">
          <p className="text-xs text-slate-400">
            メール本文、PDFからコピーしたテキスト、チャットのパッキングリスト文面をそのまま貼り付けて解析します。
          </p>
          <textarea
            value={pastedText}
            onChange={(e) => setPastedText(e.target.value)}
            placeholder={`ここにパッキングリストのテキストを貼り付けしてください...\n例:\n1. Carton 1-10: 10 CTNS / 40x30x30cm / 15.5KGS\n2. Pallet #1: 1200x1000x1600mm / GW 450KG`}
            rows={5}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs font-mono text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
          />
          <div className="flex justify-end">
            <button
              onClick={handleRunTextParse}
              disabled={!pastedText.trim()}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs px-5 py-2.5 rounded-xl shadow-md shadow-indigo-600/20 transition-all disabled:opacity-40"
            >
              <FileText className="w-4 h-4" />
              <span>テキストから明細行を自動パース</span>
            </button>
          </div>
        </div>
      )}

      {/* High-Resolution Fullscreen Lightbox Modal */}
      {lightboxSrc && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex flex-col p-4 animate-in fade-in duration-200">
          {/* Lightbox Header */}
          <div className="flex items-center justify-between bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 mb-3 shadow-lg">
            <div className="flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-indigo-400" />
              <span className="text-sm font-semibold text-slate-200">{lightboxTitle}</span>
            </div>

            {/* Zoom Controls Bar */}
            <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-lg">
              <button
                onClick={() => setLightboxZoom((z) => Math.max(0.25, z - 0.25))}
                title="縮小 (-25%)"
                className="text-slate-300 hover:text-white p-1 rounded hover:bg-slate-800"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="text-xs font-mono text-indigo-300 w-12 text-center font-bold select-none">
                {Math.round(lightboxZoom * 100)}%
              </span>
              <button
                onClick={() => setLightboxZoom((z) => Math.min(8, z + 0.25))}
                title="拡大 (+25%)"
                className="text-slate-300 hover:text-white p-1 rounded hover:bg-slate-800"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <div className="h-4 w-[1px] bg-slate-800 mx-1"></div>
              <button
                onClick={() => setLightboxZoom(1)}
                className={`text-xs px-2 py-0.5 rounded font-mono ${
                  lightboxZoom === 1 ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200 bg-slate-900'
                }`}
              >
                100%
              </button>
              <button
                onClick={() => setLightboxZoom(1.5)}
                className={`text-xs px-2 py-0.5 rounded font-mono ${
                  lightboxZoom === 1.5 ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200 bg-slate-900'
                }`}
              >
                150%
              </button>
              <button
                onClick={() => setLightboxZoom(2)}
                className={`text-xs px-2 py-0.5 rounded font-mono ${
                  lightboxZoom === 2 ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200 bg-slate-900'
                }`}
              >
                200%
              </button>
              <button
                onClick={() => setLightboxZoom(3)}
                className={`text-xs px-2 py-0.5 rounded font-mono ${
                  lightboxZoom === 3 ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200 bg-slate-900'
                }`}
              >
                300%
              </button>
            </div>

            <button
              onClick={() => setLightboxSrc(null)}
              className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white hover:bg-rose-900/50 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Image Display Area */}
          <div className="flex-1 rounded-2xl overflow-auto bg-slate-900/90 border border-slate-800 p-4 flex items-center justify-center relative shadow-inner">
            <img
              src={lightboxSrc}
              alt="High resolution viewer"
              className="transition-all duration-150 mx-auto my-auto select-none"
              style={
                lightboxZoom === 1
                  ? { maxHeight: '100%', maxWidth: '100%', objectFit: 'contain' }
                  : { width: `${lightboxZoom * 100}%`, maxWidth: 'none', maxHeight: 'none' }
              }
            />
          </div>
        </div>
      )}

    </div>
  );
};
