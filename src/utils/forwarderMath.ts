import { AirFactorType, CargoItem, ForwardingSummary } from '../types';

/**
 * Calculates Unit CBM, Total CBM, Air Volumetric Weight, and Chargeable Weight for a single cargo item
 */
export function calculateItemMetrics(
  qty: number,
  unitWeightKg: number,
  totalWeightKg: number | null,
  lengthCm: number,
  widthCm: number,
  heightCm: number,
  airFactor: AirFactorType = '6000'
): {
  calcTotalWeightKg: number;
  unitCbm: number;
  totalCbm: number;
  airVolumeWeightKg: number;
  chargeableWeightKg: number;
  warnings: string[];
} {
  const safeQty = Math.max(1, qty || 1);
  const safeL = Math.max(0, lengthCm || 0);
  const safeW = Math.max(0, widthCm || 0);
  const safeH = Math.max(0, heightCm || 0);

  // Determine total weight if not explicitly provided or if user modified unit weight
  const calcTotalWeightKg = totalWeightKg !== null && totalWeightKg > 0
    ? totalWeightKg
    : Math.round((unitWeightKg || 0) * safeQty * 100) / 100;

  // Single item CBM in m³
  const unitCbm = Math.round((safeL * safeW * safeH / 1000000) * 10000) / 10000;
  const totalCbm = Math.round((unitCbm * safeQty) * 1000) / 1000;

  // Volumetric weight calculation based on Air Factor
  let airVolumeWeightKg = 0;
  if (airFactor === '6000') {
    airVolumeWeightKg = (safeL * safeW * safeH / 6000) * safeQty;
  } else if (airFactor === '5000') {
    airVolumeWeightKg = (safeL * safeW * safeH / 5000) * safeQty;
  } else {
    // 167 kg per CBM
    airVolumeWeightKg = totalCbm * 167;
  }
  airVolumeWeightKg = Math.round(airVolumeWeightKg * 10) / 10;

  // Chargeable weight: compare total weight and volume weight, then round up to 0.5kg increments
  const rawChargeable = Math.max(calcTotalWeightKg, airVolumeWeightKg);
  const chargeableWeightKg = rawChargeable > 0 ? Math.ceil(rawChargeable * 2) / 2 : 0;

  const warnings: string[] = [];

  if (safeH > 160) {
    warnings.push('高さ160cm超：航空旅客機搭載不可 (貨物専用機 Freighter手配が必要)');
  }
  if (safeH > 228) {
    warnings.push('高さ228cm超：標準ドライコンテナの開口部限界オーバー (Open Top要検討)');
  }
  if (safeL > 300 || safeW > 200) {
    warnings.push('オーバーサイズ貨物：特殊ハンドリング機器・特殊車輛が必要な可能性あり');
  }
  if (unitWeightKg > 1500) {
    warnings.push('単体重量1.5t超：ヘビーリフト費用・大型フォークリフト費用発生');
  }
  if (airVolumeWeightKg > calcTotalWeightKg * 1.5 && calcTotalWeightKg > 0) {
    warnings.push('容積勝ち貨物：実重量より容積重量が大幅に大 (チャージャブルウェイト注意)');
  }

  return {
    calcTotalWeightKg,
    unitCbm,
    totalCbm,
    airVolumeWeightKg,
    chargeableWeightKg,
    warnings,
  };
}

/**
 * Calculates global forwarding summary statistics and container advice
 */
export function calculateForwardingSummary(items: CargoItem[]): ForwardingSummary {
  let totalQty = 0;
  let totalGrossWeightKg = 0;
  let totalCbm = 0;
  let airVolumetricWeightKg = 0;
  let airChargeableWeightKg = 0;
  let maxHeightCm = 0;
  let maxWeightSinglePkgKg = 0;
  const warningsSet = new Set<string>();

  items.forEach((item) => {
    totalQty += item.qty || 0;
    totalGrossWeightKg += item.totalWeightKg || 0;
    totalCbm += item.totalCbm || 0;
    airVolumetricWeightKg += item.airVolumeWeightKg || 0;
    airChargeableWeightKg += item.chargeableWeightKg || 0;

    if (item.heightCm > maxHeightCm) maxHeightCm = item.heightCm;
    if (item.unitWeightKg > maxWeightSinglePkgKg) maxWeightSinglePkgKg = item.unitWeightKg;

    if (item.warnings) {
      item.warnings.forEach((w) => warningsSet.add(w));
    }
  });

  totalGrossWeightKg = Math.round(totalGrossWeightKg * 100) / 100;
  totalCbm = Math.round(totalCbm * 1000) / 1000;
  airVolumetricWeightKg = Math.round(airVolumetricWeightKg * 10) / 10;
  
  // Overall Air Chargeable Weight: MAX(Total Gross Weight, Total Volumetric Weight) rounded up to nearest 0.5 kg
  const rawAirChargeable = Math.max(totalGrossWeightKg, airVolumetricWeightKg);
  airChargeableWeightKg = rawAirChargeable > 0 ? Math.ceil(rawAirChargeable * 2) / 2 : 0;

  const totalGrossWeightLbs = Math.round(totalGrossWeightKg * 2.20462 * 10) / 10;
  const totalCuft = Math.round(totalCbm * 35.3147 * 10) / 10;

  // Ocean Revenue Ton = MAX(Total CBM, Total Gross Weight in Metric Tons)
  const weightInMetricTons = totalGrossWeightKg / 1000;
  const oceanRevenueTon = Math.max(totalCbm, weightInMetricTons);

  const isVolumeHeavy = airVolumetricWeightKg > totalGrossWeightKg;

  // Container Advisory Engine
  const containerAdvice = determineContainerType(totalCbm, totalGrossWeightKg, maxHeightCm, maxWeightSinglePkgKg);

  return {
    totalQty,
    totalGrossWeightKg,
    totalGrossWeightLbs,
    totalCbm,
    totalCuft,
    airVolumetricWeightKg,
    airChargeableWeightKg,
    oceanRevenueTon: Math.round(oceanRevenueTon * 1000) / 1000,
    isVolumeHeavy,
    maxHeightCm,
    maxWeightSinglePkgKg,
    containerAdvice,
    warnings: Array.from(warningsSet),
  };
}

function determineContainerType(
  cbm: number,
  weightKg: number,
  maxHeightCm: number,
  maxWeightKg: number
): ForwardingSummary['containerAdvice'] {
  const weightTon = weightKg / 1000;
  const notes: string[] = [];

  if (cbm <= 0) {
    return {
      recommendedType: 'LCL',
      fillPercentage: 0,
      description: '貨物データ未入力',
      notes: ['採寸データを登録すると、コンテナ最適試算を表示します。'],
    };
  }

  // 20GP capacity: ~28 CBM, Max 21.8 Ton payload
  // 40GP capacity: ~58 CBM, Max 26.5 Ton payload
  // 40HC capacity: ~68 CBM, Max 26.5 Ton payload

  if (maxHeightCm > 228) {
    notes.push('⚠️ 貨物高さが228cmを超えています。通常ドライコンテナではなくOpen Topコンテナ手配を検討してください。');
  }

  if (cbm < 15 && weightTon < 10) {
    const lclFillRatio = Math.round((cbm / 28) * 100);
    return {
      recommendedType: 'LCL',
      fillPercentage: lclFillRatio,
      description: '海上小口混載 (LCL) 推奨',
      notes: [
        `総容積 ${cbm} CBM (${weightTon.toFixed(2)} R/T)。20'GP満載比率は約 ${lclFillRatio}% です。`,
        '単独FCLコンテナよりLCL(混載)の方が運賃トータルコストを大幅に抑えられます。',
        ...notes,
      ],
    };
  } else if (cbm <= 28 && weightTon <= 21.8) {
    const fillPercent = Math.round((cbm / 28) * 100);
    return {
      recommendedType: '20GP',
      fillPercentage: Math.min(100, fillPercent),
      description: "20フィートドライコンテナ (20'GP) 1本",
      notes: [
        `積載容積率: 約 ${fillPercent}% (目安限界: 28-30 CBM, 最大重量: 21.8 ton)`,
        'LCLからFCL(20GP)へ切替ることでCFSチャージやデバンニング費用の削減が可能です。',
        ...notes,
      ],
    };
  } else if (cbm <= 58 && weightTon <= 26.5) {
    const fillPercent = Math.round((cbm / 58) * 100);
    return {
      recommendedType: '40GP',
      fillPercentage: Math.min(100, fillPercent),
      description: "40フィートドライコンテナ (40'GP) 1本",
      notes: [
        `積載容積率: 約 ${fillPercent}% (目安限界: 58-60 CBM, 最大重量: 26.5 ton)`,
        '20GP×2本にするより40GP×1本の方が海上運賃・陸送費ともに割安になります。',
        ...notes,
      ],
    };
  } else if (cbm <= 68 && weightTon <= 26.5) {
    const fillPercent = Math.round((cbm / 68) * 100);
    return {
      recommendedType: '40HC',
      fillPercentage: Math.min(100, fillPercent),
      description: "40フィートハイキューブコンテナ (40'HC) 1本",
      notes: [
        `積載容積率: 約 ${fillPercent}% (目安限界: 68-70 CBM, 背高コンテナ 高さ内寸2.69m)`,
        '高さのある貨物や軽量大体積貨物の一括輸送に最適です。',
        ...notes,
      ],
    };
  } else {
    const count40hc = Math.ceil(cbm / 65);
    return {
      recommendedType: 'MULTI_FCL',
      fillPercentage: 100,
      description: `複数コンテナ手配要 (${count40hc}本相当の40'HC/20'GP組み合わせ)`,
      notes: [
        `総容積 ${cbm} CBM / 重量 ${weightTon.toFixed(2)} ton。大型バンニング計画が必要です。`,
        '船社へのスペース問い合わせ・本船枠確保を早期に行ってください。',
        ...notes,
      ],
    };
  }
}
