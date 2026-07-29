/**
 * CargoExtract AI Grid Pro - Data Models & Types
 */

export type PackagingUnit = 'CTN' | 'PLT' | 'CASE' | 'PKG' | 'CRATE' | 'BND' | 'BGS' | 'DRUM' | 'ROLL' | 'PCS';

export interface CargoItem {
  id: string;
  itemNo: string;
  description: string;
  qty: number;
  unit: PackagingUnit;
  unitWeightKg: number;
  totalWeightKg: number;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
  unitCbm: number;
  totalCbm: number;
  airVolumeWeightKg: number;
  chargeableWeightKg: number;
  warnings?: string[];
  rawLineText?: string;
}

export type AirFactorType = '6000' | '5000' | '167'; // 1:6000 (IATA standard), 1:5000 (Express/Courier), 1:167 (1CBM=167kg)

export interface PreprocessOptions {
  contrast: number; // 0 to 100
  brightness: number; // -50 to 50
  grayscale: boolean;
  binarize: boolean;
  binarizeThreshold: number; // 0 to 255
  deskew: boolean;
  maxLengthCm: number; // default 140
  maxWidthCm: number;  // default 140
  maxHeightCm: number; // default 160
  autoConvertMmToCm: boolean; // Auto convert if >300 or 'mm' found
  airFactor: AirFactorType;
}

export interface ForwardingSummary {
  totalQty: number;
  totalGrossWeightKg: number;
  totalGrossWeightLbs: number;
  totalCbm: number;
  totalCuft: number;
  airVolumetricWeightKg: number;
  airChargeableWeightKg: number;
  oceanRevenueTon: number;
  isVolumeHeavy: boolean;
  maxHeightCm: number;
  maxWeightSinglePkgKg: number;
  containerAdvice: {
    recommendedType: 'LCL' | '20GP' | '40GP' | '40HC' | 'MULTI_FCL';
    fillPercentage: number;
    description: string;
    notes: string[];
  };
  warnings: string[];
}

export interface ParsedLineResult {
  rawLine: string;
  itemNo?: string;
  description?: string;
  qty?: number;
  unit?: PackagingUnit;
  weightKg?: number;
  lengthCm?: number;
  widthCm?: number;
  heightCm?: number;
  cbm?: number;
  confidence: number;
  matchedPattern: string;
}
