import React, { useState } from 'react';
import { Terminal, ChevronDown, ChevronUp, Copy, Check, Code, Search } from 'lucide-react';
import { ParsedLineResult } from '../types';

interface DebugInspectorProps {
  rawOcrText: string;
  parsedLines: ParsedLineResult[];
}

export const DebugInspector: React.FC<DebugInspectorProps> = ({ rawOcrText, parsedLines }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopyRaw = () => {
    navigator.clipboard.writeText(rawOcrText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-lg overflow-hidden mb-8">
      
      {/* Header Toggle */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full p-4 flex items-center justify-between bg-slate-925 hover:bg-slate-850 transition-colors text-left"
      >
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-indigo-400" />
          <span className="text-xs font-bold text-slate-200">
            Raw OCR テキスト & 正規表現パース解析インスペクター
          </span>
          <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded-full font-mono">
            {parsedLines.length}件の判定ログ
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span>{isOpen ? '閉じる' : '詳細ログを表示'}</span>
          {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </div>
      </button>

      {/* Expanded Inspector Panel */}
      {isOpen && (
        <div className="p-4 border-t border-slate-800 space-y-4 bg-slate-950 font-mono text-xs">
          
          {/* Raw Text Output */}
          <div>
            <div className="flex items-center justify-between mb-1 text-slate-400 text-[11px]">
              <span className="font-semibold text-slate-300">抽出テキスト (Raw String):</span>
              <button
                onClick={handleCopyRaw}
                className="flex items-center gap-1 text-indigo-400 hover:underline"
              >
                {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copied ? 'コピー完了' : '生テキストコピー'}</span>
              </button>
            </div>
            <textarea
              readOnly
              value={rawOcrText || '(テキストデータはありません)'}
              rows={4}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl p-3 text-slate-300 font-mono text-[11px] focus:outline-none"
            />
          </div>

          {/* Line by line parse debug log */}
          <div>
            <span className="font-semibold text-slate-300 text-[11px] block mb-2">
              行別 正規表現抽出デバッグログ:
            </span>
            <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
              {parsedLines.length === 0 ? (
                <p className="text-slate-500 italic">解析ログはありません。</p>
              ) : (
                parsedLines.map((line, idx) => (
                  <div
                    key={idx}
                    className="p-2 bg-slate-900 border border-slate-850 rounded-lg flex flex-col md:flex-row md:items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 overflow-hidden">
                      <span className="text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded">
                        #{idx + 1}
                      </span>
                      <span className="text-slate-200 truncate">{line.rawLine}</span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 text-[10px]">
                      <span className="text-indigo-400 bg-indigo-950 px-1.5 py-0.5 rounded border border-indigo-800">
                        {line.matchedPattern}
                      </span>
                      <span className="text-emerald-400 font-bold">
                        確信度: {Math.round(line.confidence * 100)}%
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>
      )}

    </div>
  );
};
