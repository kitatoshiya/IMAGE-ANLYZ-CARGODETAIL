import { CargoItem, PackagingUnit, ParsedLineResult, PreprocessOptions } from '../types';
import { calculateItemMetrics } from './forwarderMath';

/**
 * Normalizes packaging unit names into standard Forwarder codes
 */
export function normalizePackagingUnit(raw: string): PackagingUnit {
  if (!raw) return 'CTN';
  const u = raw.toUpperCase().trim();
  if (u.includes('CARTON') || u.includes('CTN') || u.includes('BOX') || u.includes('箱')) return 'CTN';
  if (u.includes('PALLET') || u.includes('PLT') || u.includes('パレット')) return 'PLT';
  if (u.includes('CASE') || u.includes('WOODEN') || u.includes('木箱')) return 'CASE';
  if (u.includes('CRATE') || u.includes('クレート')) return 'CRATE';
  if (u.includes('PKG') || u.includes('PACKAGE') || u.includes('梱包') || u.includes('包')) return 'PKG';
  if (u.includes('BUNDLE') || u.includes('BND') || u.includes('束')) return 'BND';
  if (u.includes('BAG') || u.includes('BGS') || u.includes('袋')) return 'BGS';
  if (u.includes('DRUM') || u.includes('ドラム')) return 'DRUM';
  if (u.includes('ROLL') || u.includes('ロール')) return 'ROLL';
  return 'CTN';
}

/**
 * Cleans up common OCR misreadings of decimal numbers (e.g., "1. 0" -> "1.0", "1,0" -> "1.0", "1.o" -> "1.0")
 */
export function cleanDecimalNumbers(text: string): string {
  if (!text) return '';

  return text
    // 1. Fix spaces around decimal point or faint mark: "2 . 0" -> "2.0", "2 .0" -> "2.0", "2. 0" -> "2.0"
    .replace(/(\d+)\s*[\.\,\·\•\'\`\^\~\-\_]\s*(\d+)/g, '$1.$2')
    // 2. Fix OCR reading single digit space single digit (e.g., "2 0" -> "2.0", "1 5" -> "1.5")
    .replace(/\b(\d)\s+(\d)\b/g, '$1.$2')
    // 3. Fix OCR misreading dot as comma for 1-2 digits decimal: "1,0" -> "1.0", "12,5" -> "12.5" (excluding 3-digit thousand groups like 1,200)
    .replace(/(\d+),(\d{1,2})(?!\d)/g, '$1.$2')
    // 4. Fix OCR misreading letter O/o/Q as zero after a dot or space: "1.o" -> "1.0", "2.O" -> "2.0", "2 O" -> "2.0"
    .replace(/(\d+[\.\s])[oOQ]\b/gi, '$10')
    // 5. Fix middle dots / degree / bullet / colon misread as dot between digits: "1·0" -> "1.0", "1°0" -> "1.0", "1:0" -> "1.0"
    .replace(/(\d+)[·°•:;](\d+)/g, '$1.$2')
    // 6. Remove thousand-separating commas from 3-digit groups: 1,200.0 -> 1200.0
    .replace(/(\d+),(\d{3})/g, '$1$2');
}

/**
 * Normalizes raw text before line parsing (ensures items jammed into single lines get split)
 */
function normalizeRawText(rawText: string): string[] {
  if (!rawText) return [];

  // Clean decimal numbers and format
  let cleanText = cleanDecimalNumbers(rawText);

  // Replace common item prefixes with newlines to ensure each cargo line is isolated
  cleanText = cleanText
    .replace(/([0-9]+\.\s+[A-Za-z])/g, '\n$1')
    .replace(/([0-9]+\s*[\)\:]\s*)/g, '\n$1')
    .replace(/(LINE\s*#?\d+:?)/gi, '\n$1')
    .replace(/(ITEM\s*#?\d+:?)/gi, '\n$1')
    .replace(/(NO\.?\s*#?\d+:?)/gi, '\n$1')
    .replace(/(\d+\s*(?:CTNS?|CARTONS?|PALLETS?|PLTS?|CASES?|PKGS?|CRATES?|BND|BGS?|PCS|箱|個))/gi, '\n$1');

  // Split into initial lines
  const rawLines = cleanText.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0);
  const resultLines: string[] = [];

  for (const line of rawLines) {
    // Check if multiple dimension patterns exist in a single line (e.g. "100x80x50 ... 120x100x150")
    const dimMatches = [...line.matchAll(/(\d+(?:\.\d+)?)\s*(?:[xX\*×✕]|BY|[\/\-–])\s*(\d+(?:\.\d+)?)\s*(?:[xX\*×✕]|BY|[\/\-–])\s*(\d+(?:\.\d+)?)/gi)];
    if (dimMatches.length > 1) {
      let lastIndex = 0;
      for (let i = 0; i < dimMatches.length; i++) {
        const nextIndex = i < dimMatches.length - 1 ? (dimMatches[i + 1].index || line.length) : line.length;
        const subLine = line.substring(lastIndex, nextIndex).trim();
        if (subLine) {
          resultLines.push(subLine);
        }
        lastIndex = nextIndex;
      }
    } else {
      resultLines.push(line);
    }
  }

  return resultLines;
}

/**
 * Main parser engine that turns raw text or OCR output into structured CargoItem rows
 */
export function parseRawText(rawText: string, options: PreprocessOptions): {
  items: CargoItem[];
  parsedLines: ParsedLineResult[];
} {
  if (!rawText || !rawText.trim()) {
    return { items: [], parsedLines: [] };
  }

  const lines = normalizeRawText(rawText);
  const items: CargoItem[] = [];
  const parsedLines: ParsedLineResult[] = [];

  let lineCounter = 1;

  for (const line of lines) {
    // Skip obvious header or non-cargo title line without numbers
    if (isHeaderOrNoiseLine(line)) {
      continue;
    }

    const lineResults = parseSingleLineAllMatches(line, options, lineCounter);
    if (lineResults && lineResults.length > 0) {
      for (const res of lineResults) {
        parsedLines.push(res.parsedResult);

        const qty = res.parsedResult.qty || 1;
        const unit = res.parsedResult.unit || 'CTN';
        const lCm = res.parsedResult.lengthCm || 0;
        const wCm = res.parsedResult.widthCm || 0;
        const hCm = res.parsedResult.heightCm || 0;

        const unitWt = res.parsedResult.weightKg || 0;

        const metrics = calculateItemMetrics(
          qty,
          unitWt,
          null,
          lCm,
          wCm,
          hCm,
          options.airFactor
        );

        const item: CargoItem = {
          id: `cargo-${Date.now()}-${lineCounter}-${Math.random().toString(36).substring(2, 6)}`,
          itemNo: res.parsedResult.itemNo || `${lineCounter}`,
          description: res.parsedResult.description || `明細 #${lineCounter}`,
          qty,
          unit,
          unitWeightKg: unitWt,
          totalWeightKg: metrics.calcTotalWeightKg,
          lengthCm: lCm,
          widthCm: wCm,
          heightCm: hCm,
          unitCbm: metrics.unitCbm,
          totalCbm: metrics.totalCbm,
          airVolumeWeightKg: metrics.airVolumeWeightKg,
          chargeableWeightKg: metrics.chargeableWeightKg,
          warnings: metrics.warnings,
          rawLineText: line,
        };

        items.push(item);
        lineCounter++;
      }
    }
  }

  // Fallback if structured parsing yielded nothing: use global regex search across entire text
  if (items.length === 0) {
    const bulkMatch = parseBulkFreeText(rawText, options);
    if (bulkMatch) {
      items.push(...bulkMatch.items);
      parsedLines.push(...bulkMatch.parsedLines);
    }
  }

  return { items, parsedLines };
}

function isHeaderOrNoiseLine(line: string): boolean {
  const upper = line.toUpperCase().trim();
  // Pure headers without any numbers
  if (
    (upper.includes('PACKING LIST') ||
      upper.includes('INVOICE NO') ||
      upper.includes('SIGNATURE') ||
      upper.startsWith('===') ||
      upper.startsWith('---') ||
      upper.includes('SHIPPED BY') ||
      upper.includes('CONSIGNEE') ||
      upper.includes('PAGE 1')) &&
    !/\d/.test(upper)
  ) {
    return true;
  }

  // Skip table header text rows that contain no numeric values
  if (/^(NO|ITEM|LINE)\s+(DESCRIPTION|COMMODITY|MARK)\s+(QTY|QUANTITY)/i.test(upper) && !/\d{2,}/.test(upper)) {
    return true;
  }

  return false;
}

interface ParsedMatch {
  parsedResult: ParsedLineResult;
}

/**
 * Extracts all valid cargo item patterns from a single line of text
 */
function parseSingleLineAllMatches(
  line: string,
  options: PreprocessOptions,
  currentLineNum: number
): ParsedMatch[] {
  const matches: ParsedMatch[] = [];

  // Clean decimal numbers and normalize line
  const cleanLine = cleanDecimalNumbers(line);

  // Pattern 1: Dimensions with separators like 110x110x148, 120.5*80.0*100, 120/100/80 cm / mm
  const dimGlobalRegex = /(\d+(?:\.\d+)?)\s*(?:[xX\*×✕]|BY|[\/\-–])\s*(\d+(?:\.\d+)?)\s*(?:[xX\*×✕]|BY|[\/\-–])\s*(\d+(?:\.\d+)?)\s*(mm|cm|m|inch|in)?/gi;

  const dimMatches = [...cleanLine.matchAll(dimGlobalRegex)];

  // Pattern 2: Qty + Unit (e.g. 10 CTNS, 3 PALLETS, 5 WOODEN CASES)
  const qtyUnitRegex = /(\d+)\s*(CTNS?|CARTONS?|PALLETS?|PLTS?|CASES?|PKGS?|PACKAGES?|CRATES?|BND|BUNDLES?|BGS?|BAGS?|DRUMS?|ROLLS?|PCS|箱|個|包|束)/i;
  const qtyUnitMatch = cleanLine.match(qtyUnitRegex);

  // Pattern 3: Weight (e.g. GW 150.5 KGS, WT(KG) 450, G.W. 450KG, 125KG)
  const explicitWtRegex = /(?:G\.?W\.?|GROSS\s*WT|WT(?:\(KG\))?|WEIGHT(?:\(KG\))?|重量|KG|KGS)[:\s=]*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:KGS?|KG)/i;
  const wtMatch = cleanLine.match(explicitWtRegex);

  let defaultQty = 1;
  let defaultUnit: PackagingUnit = 'CTN';
  if (qtyUnitMatch) {
    defaultQty = parseInt(qtyUnitMatch[1], 10) || 1;
    defaultUnit = normalizePackagingUnit(qtyUnitMatch[2]);
  }

  let defaultWeightKg = 0;
  if (wtMatch) {
    const rawVal = wtMatch[1] || wtMatch[2];
    if (rawVal) {
      defaultWeightKg = parseFloat(rawVal);
      if (cleanLine.toUpperCase().includes('LBS') || cleanLine.toUpperCase().includes('LB')) {
        defaultWeightKg = Math.round((defaultWeightKg / 2.20462) * 10) / 10;
      }
    }
  }

  // Extract Item No if present at the start of line
  let baseItemNo = `${currentLineNum}`;
  const firstWord = cleanLine.split(/\s+/)[0];
  if (/^\d+$/.test(firstWord) || /^#?\d+$/.test(firstWord)) {
    baseItemNo = firstWord.replace('#', '');
  }

  // CASE 1: Line has explicit dimension match (e.g. 120x100x145)
  if (dimMatches.length > 0) {
    let matchIdx = 1;
    for (const match of dimMatches) {
      let val1 = parseFloat(match[1]);
      let val2 = parseFloat(match[2]);
      let val3 = parseFloat(match[3]);
      const unitTag = (match[4] || '').toLowerCase();

      if (unitTag === 'mm' || (options.autoConvertMmToCm && (val1 > 300 || val2 > 300 || val3 > 300))) {
        val1 = Math.round((val1 / 10) * 10) / 10;
        val2 = Math.round((val2 / 10) * 10) / 10;
        val3 = Math.round((val3 / 10) * 10) / 10;
      } else if (unitTag === 'm') {
        val1 = val1 * 100;
        val2 = val2 * 100;
        val3 = val3 * 100;
      } else if (unitTag === 'inch' || unitTag === 'in') {
        val1 = Math.round(val1 * 2.54 * 10) / 10;
        val2 = Math.round(val2 * 2.54 * 10) / 10;
        val3 = Math.round(val3 * 2.54 * 10) / 10;
      }

      let itemWeight = defaultWeightKg;
      if (itemWeight === 0) {
        const lineWithoutDim = cleanLine.replace(dimGlobalRegex, '');
        const extraNumMatch = lineWithoutDim.match(/(\d+(?:\.\d+)?)/);
        if (extraNumMatch) {
          const numVal = parseFloat(extraNumMatch[1]);
          if (numVal !== parseInt(baseItemNo, 10) && (!qtyUnitMatch || numVal !== defaultQty)) {
            itemWeight = numVal;
          }
        }
      }

      const itemNo = dimMatches.length > 1 ? `${baseItemNo}-${matchIdx}` : baseItemNo;

      matches.push({
        parsedResult: {
          rawLine: line,
          itemNo,
          description: `明細 #${itemNo}`,
          qty: defaultQty,
          unit: defaultUnit,
          weightKg: itemWeight,
          lengthCm: val1,
          widthCm: val2,
          heightCm: val3,
          confidence: 0.95,
          matchedPattern: '[DIM + QTY Match]',
        },
      });
      matchIdx++;
    }
    return matches;
  }

  // CASE 2: Tabular line without 'x' separator (e.g. "1 10 PLT 420.0 120.0 100.0 145.0")
  const allNumbers = (cleanLine.match(/\d+(?:\.\d+)?/g) || []).map(Number);

  if (allNumbers.length >= 3) {
    // If multiple records of numbers exist on this line, chunk and extract ALL records!
    if (allNumbers.length >= 6 && allNumbers.length % 6 === 0) {
      // Multiple records of [itemNo, qty, weight, L, W, H]
      for (let i = 0; i < allNumbers.length; i += 6) {
        const itemNo = String(allNumbers[i]);
        const q = Math.round(allNumbers[i + 1]) || 1;
        const w = allNumbers[i + 2];
        let lCm = allNumbers[i + 3];
        let wCm = allNumbers[i + 4];
        let hCm = allNumbers[i + 5];

        if (options.autoConvertMmToCm && (lCm > 300 || wCm > 300 || hCm > 300)) {
          lCm = Math.round((lCm / 10) * 10) / 10;
          wCm = Math.round((wCm / 10) * 10) / 10;
          hCm = Math.round((hCm / 10) * 10) / 10;
        }

        matches.push({
          parsedResult: {
            rawLine: line,
            itemNo,
            description: `明細 #${itemNo}`,
            qty: q,
            unit: defaultUnit,
            weightKg: w,
            lengthCm: lCm,
            widthCm: wCm,
            heightCm: hCm,
            confidence: 0.9,
            matchedPattern: '[Tabular Multi-Record 6-Col]',
          },
        });
      }
      return matches;
    } else if (allNumbers.length >= 5 && allNumbers.length % 5 === 0) {
      // Multiple records of [qty, weight, L, W, H]
      let subIdx = 1;
      for (let i = 0; i < allNumbers.length; i += 5) {
        const q = Math.round(allNumbers[i]) || 1;
        const w = allNumbers[i + 1];
        let lCm = allNumbers[i + 2];
        let wCm = allNumbers[i + 3];
        let hCm = allNumbers[i + 4];

        if (options.autoConvertMmToCm && (lCm > 300 || wCm > 300 || hCm > 300)) {
          lCm = Math.round((lCm / 10) * 10) / 10;
          wCm = Math.round((wCm / 10) * 10) / 10;
          hCm = Math.round((hCm / 10) * 10) / 10;
        }

        const itemNo = allNumbers.length > 5 ? `${baseItemNo}-${subIdx}` : baseItemNo;
        matches.push({
          parsedResult: {
            rawLine: line,
            itemNo,
            description: `明細 #${itemNo}`,
            qty: q,
            unit: defaultUnit,
            weightKg: w,
            lengthCm: lCm,
            widthCm: wCm,
            heightCm: hCm,
            confidence: 0.88,
            matchedPattern: '[Tabular Multi-Record 5-Col]',
          },
        });
        subIdx++;
      }
      return matches;
    }

    // Standard single-record or non-exact multiple tabular parsing
    let lCm = 0, wCm = 0, hCm = 0;
    let qty = qtyUnitMatch ? defaultQty : 1;
    let weightKg = defaultWeightKg;

    if (allNumbers.length === 3) {
      [lCm, wCm, hCm] = allNumbers;
    } else if (allNumbers.length === 4) {
      if (qtyUnitMatch) {
        weightKg = weightKg || allNumbers[0];
      } else {
        // First number is Weight (Wt in kg), default Qty is 1
        qty = 1;
        weightKg = allNumbers[0];
      }
      [lCm, wCm, hCm] = allNumbers.slice(1);
    } else {
      // Take the last 3 numbers as L, W, H dimensions for this single row
      const last3 = allNumbers.slice(-3);
      [lCm, wCm, hCm] = last3;

      const remaining = allNumbers.slice(0, -3);
      if (remaining.length >= 2) {
        if (qtyUnitMatch) {
          qty = Math.round(remaining[remaining.length - 2]) || defaultQty;
          weightKg = remaining[remaining.length - 1] || weightKg;
        } else {
          qty = 1;
          weightKg = remaining[remaining.length - 1] || weightKg;
        }
      } else if (remaining.length === 1) {
        weightKg = remaining[0];
        if (!qtyUnitMatch) qty = 1;
      }
    }

    if (options.autoConvertMmToCm && (lCm > 300 || wCm > 300 || hCm > 300)) {
      lCm = Math.round((lCm / 10) * 10) / 10;
      wCm = Math.round((wCm / 10) * 10) / 10;
      hCm = Math.round((hCm / 10) * 10) / 10;
    }

    matches.push({
      parsedResult: {
        rawLine: line,
        itemNo: baseItemNo,
        description: `明細 #${baseItemNo}`,
        qty,
        unit: defaultUnit,
        weightKg,
        lengthCm: lCm,
        widthCm: wCm,
        heightCm: hCm,
        confidence: 0.85,
        matchedPattern: '[Tabular Multi-Number Match]',
      },
    });
    return matches;
  }

  // CASE 3: Line has quantity or weight (skip single random digit isolated lines like "1")
  if ((qtyUnitMatch || defaultWeightKg > 0) && cleanLine.length > 2) {
    matches.push({
      parsedResult: {
        rawLine: line,
        itemNo: baseItemNo,
        description: `明細 #${baseItemNo}`,
        qty: defaultQty,
        unit: defaultUnit,
        weightKg: defaultWeightKg,
        lengthCm: 0,
        widthCm: 0,
        heightCm: 0,
        confidence: 0.7,
        matchedPattern: '[QTY/WT Match]',
      },
    });
  }

  return matches;
}

/**
 * Fallback bulk text parser
 */
function parseBulkFreeText(rawText: string, options: PreprocessOptions): {
  items: CargoItem[];
  parsedLines: ParsedLineResult[];
} | null {
  const dimGlobalRegex = /(\d+(?:\.\d+)?)\s*(?:[xX\*×✕]|BY|[\/\-–])\s*(\d+(?:\.\d+)?)\s*(?:[xX\*×✕]|BY|[\/\-–])\s*(\d+(?:\.\d+)?)/g;
  let match;
  const items: CargoItem[] = [];
  const parsedLines: ParsedLineResult[] = [];
  let idx = 1;

  while ((match = dimGlobalRegex.exec(rawText)) !== null) {
    let l = parseFloat(match[1]);
    let w = parseFloat(match[2]);
    let h = parseFloat(match[3]);

    if (options.autoConvertMmToCm && (l > 300 || w > 300 || h > 300)) {
      l = Math.round((l / 10) * 10) / 10;
      w = Math.round((w / 10) * 10) / 10;
      h = Math.round((h / 10) * 10) / 10;
    }

    const metrics = calculateItemMetrics(1, 0, null, l, w, h, options.airFactor);

    items.push({
      id: `bulk-${Date.now()}-${idx}`,
      itemNo: `${idx}`,
      description: `採寸データ #${idx}`,
      qty: 1,
      unit: 'CTN',
      unitWeightKg: 0,
      totalWeightKg: 0,
      lengthCm: l,
      widthCm: w,
      heightCm: h,
      unitCbm: metrics.unitCbm,
      totalCbm: metrics.totalCbm,
      airVolumeWeightKg: metrics.airVolumeWeightKg,
      chargeableWeightKg: metrics.chargeableWeightKg,
      warnings: metrics.warnings,
      rawLineText: match[0],
    });

    parsedLines.push({
      rawLine: match[0],
      lengthCm: l,
      widthCm: w,
      heightCm: h,
      confidence: 0.8,
      matchedPattern: '[Global Dimension Match]',
    });

    idx++;
  }

  if (items.length > 0) {
    return { items, parsedLines };
  }

  return null;
}

