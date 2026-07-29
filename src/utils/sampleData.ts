import { CargoItem } from '../types';
import { calculateItemMetrics } from './forwarderMath';

export interface SampleDataset {
  id: string;
  name: string;
  badge: string;
  type: 'air' | 'ocean' | 'carton' | 'rawText';
  description: string;
  rawText: string;
  sampleImagePlaceholderUrl?: string;
  items: CargoItem[];
}

export const SAMPLE_DATASETS: SampleDataset[] = [
  {
    id: 'sample-air-precision',
    name: '✈️ 航空貨物 (電子精密機器・パレット&カートン混載)',
    badge: 'AIR FREIGHT',
    type: 'air',
    description: '成田・羽田発 欧米向け。木枠パレットとカートンの混載。容積勝ち(Light Cargo)の典型例。',
    rawText: `PACKING LIST / SPECIFICATION
INV NO: TYO-2026-0894
SHIPPER: TOKYO ELECTRONICS MFG CORP

NO  DESCRIPTION         QTY   UNIT  GW(KG)   L(CM)  W(CM)  H(CM)
1   CONTROL UNIT PLT #1 2     PLT   420.0    120.0  100.0  145.0
2   POWER MODULE CTNS   10    CTN   185.0    55.0   45.0   38.0
3   SENSOR ARRAY PKG    4     PLT   310.0    110.0  110.0  165.0
4   SPARE PARTS CTN     5     CTN   45.0     40.0   30.0   25.0
5   CABLE HARNESS BND   2     BND   60.0     150.0  40.0   30.0`,
    items: [
      createSampleItem('1', '1', 'CONTROL UNIT PLT #1', 2, 'PLT', 210, 120, 100, 145),
      createSampleItem('2', '2', 'POWER MODULE CTNS', 10, 'CTN', 18.5, 55, 45, 38),
      createSampleItem('3', '3', 'SENSOR ARRAY PKG', 4, 'PLT', 77.5, 110, 110, 165),
      createSampleItem('4', '4', 'SPARE PARTS CTN', 5, 'CTN', 9.0, 40, 30, 25),
      createSampleItem('5', '5', 'CABLE HARNESS BND', 2, 'BND', 30.0, 150, 40, 30),
    ],
  },
  {
    id: 'sample-ocean-machinery',
    name: '🚢 海上貨物 (産業用機械・強化木箱 20GP/40HC試算用)',
    badge: 'OCEAN FCL/LCL',
    type: 'ocean',
    description: '横浜・神戸発 東南アジア向け大型木箱。ヘビーリフト・バンニング制限・コンテナ開口部チェックに最適。',
    rawText: `COMMODITY PACKING SPECIFICATION (HEAVY MACHINERY)
BOOKING REF: OSK-SEA-9912

LINE  MARK & NO.        QTY   UNIT  GW(KG)   L(CM)  W(CM)  H(CM)
1     CASE #1 HEAVY PUMP 1    CASE  2450.0   220.0  180.0  210.0
2     CASE #2 MOTOR UNIT 2    CASE  1800.0   195.0  160.0  185.0
3     CASE #3 PIPING KIT 1    CASE  850.0    310.0  120.0  140.0
4     PLT #4 ACCESSORIES 3    PLT   520.0    120.0  100.0  150.0`,
    items: [
      createSampleItem('m1', '1', 'CASE #1 HEAVY PUMP', 1, 'CASE', 2450, 220, 180, 210),
      createSampleItem('m2', '2', 'CASE #2 MOTOR UNIT', 2, 'CASE', 1800, 195, 160, 185),
      createSampleItem('m3', '3', 'CASE #3 PIPING KIT', 1, 'CASE', 850, 310, 120, 140),
      createSampleItem('m4', '4', 'PLT #4 ACCESSORIES', 3, 'PLT', 173.3, 120, 100, 150),
    ],
  },
  {
    id: 'sample-ecommerce-cartons',
    name: '📦 アパレル・Eコマース小口 (20カートン大量明細)',
    badge: 'COURIER / LCL',
    type: 'carton',
    description: '標準ダンボール箱詰め小口貨物。mm単位やミリメートル表記からの自動変換テスト。',
    rawText: `EC SHIPMENT DETAILS (GUANGZHOU -> TOKYO)
1. OUTERWEAR JACKET: 8 CTNS / 600x400x500mm / GW 18.5KGS/CTN
2. DENIM PANTS: 6 CTNS / 500x380x350mm / GW 14.0KGS/CTN
3. T-SHIRTS BOX: 4 CTNS / 400x300x300mm / GW 9.5KGS/CTN
4. FOOTWEAR BOX: 2 CTNS / 650x450x400mm / GW 12.0KGS/CTN`,
    items: [
      createSampleItem('e1', '1', 'OUTERWEAR JACKET', 8, 'CTN', 18.5, 60, 40, 50),
      createSampleItem('e2', '2', 'DENIM PANTS', 6, 'CTN', 14.0, 50, 38, 35),
      createSampleItem('e3', '3', 'T-SHIRTS BOX', 4, 'CTN', 9.5, 40, 30, 30),
      createSampleItem('e4', '4', 'FOOTWEAR BOX', 2, 'CTN', 12.0, 65, 45, 40),
    ],
  },
  {
    id: 'sample-unstructured-chat',
    name: '📝 未整形コピペテキスト (メール・チャットからの不揃い文章)',
    badge: 'RAW TEXT OCR',
    type: 'rawText',
    description: '荷主や現地フォワーダーからWeChat/Skype/メールで届いた不規則な見積依頼テキスト。',
    rawText: `お世話になっております。次回出荷予定の貨物サイズです。見積もりお願いします。
- パレット1: 120*100*160 cm, 350kg x 2パレット
- 木箱A: 210 x 140 x 180cm GW: 1,200kg (1箱)
- カートン: 48*36*28cm 18kg が15箱あります。
よろしくお願いいたします。`,
    items: [
      createSampleItem('u1', '1', 'パレット1', 2, 'PLT', 350, 120, 100, 160),
      createSampleItem('u2', '2', '木箱A', 1, 'CASE', 1200, 210, 140, 180),
      createSampleItem('u3', '3', 'カートン', 15, 'CTN', 18, 48, 36, 28),
    ],
  },
];

function createSampleItem(
  id: string,
  itemNo: string,
  desc: string,
  qty: number,
  unit: any,
  unitWtKg: number,
  l: number,
  w: number,
  h: number
): CargoItem {
  const metrics = calculateItemMetrics(qty, unitWtKg, null, l, w, h, '6000');
  return {
    id: `sample-${id}`,
    itemNo,
    description: desc,
    qty,
    unit,
    unitWeightKg: unitWtKg,
    totalWeightKg: metrics.calcTotalWeightKg,
    lengthCm: l,
    widthCm: w,
    heightCm: h,
    unitCbm: metrics.unitCbm,
    totalCbm: metrics.totalCbm,
    airVolumeWeightKg: metrics.airVolumeWeightKg,
    chargeableWeightKg: metrics.chargeableWeightKg,
    warnings: metrics.warnings,
    rawLineText: `${desc} | ${qty} ${unit} | ${l}x${w}x${h}cm | ${unitWtKg}kg`,
  };
}
