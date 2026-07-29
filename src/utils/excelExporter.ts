import ExcelJS from 'exceljs';
import { CargoItem, ForwardingSummary } from '../types';

export async function exportToStyledExcel(items: CargoItem[], summary: ForwardingSummary): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'CargoExtract AI Grid Pro';
  workbook.created = new Date();

  const worksheet = workbook.addWorksheet('Packing List', {
    views: [{ showGridLines: true }],
  });

  // Column definitions & widths
  worksheet.columns = [
    { key: 'itemNo', width: 12 },
    { key: 'qty', width: 14 },
    { key: 'unit', width: 14 },
    { key: 'unitWeightKg', width: 18 },
    { key: 'totalWeightKg', width: 18 },
    { key: 'lengthCm', width: 15 },
    { key: 'widthCm', width: 15 },
    { key: 'heightCm', width: 15 },
    { key: 'unitCbm', width: 16 },
    { key: 'totalCbm', width: 18 },
  ];

  // Thin border style
  const thinBorder: Partial<ExcelJS.Borders> = {
    top: { style: 'thin', color: { argb: 'CBD5E1' } },
    left: { style: 'thin', color: { argb: 'CBD5E1' } },
    bottom: { style: 'thin', color: { argb: 'CBD5E1' } },
    right: { style: 'thin', color: { argb: 'CBD5E1' } },
  };

  // Header Title Block (Row 1 & 2)
  worksheet.mergeCells('A1:J1');
  const titleCell = worksheet.getCell('A1');
  titleCell.value = '国際貨物 パッキングリスト (CARGO PACKING LIST)';
  titleCell.font = { name: 'Meiryo', size: 16, bold: true, color: { argb: 'FFFFFF' } };
  titleCell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: '0F172A' }, // Slate 900
  };
  titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
  worksheet.getRow(1).height = 36;

  worksheet.mergeCells('A2:J2');
  const subTitleCell = worksheet.getCell('A2');
  const nowStr = new Date().toLocaleString('ja-JP', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  subTitleCell.value = `発行日時: ${nowStr} | システム: CargoExtract AI Grid Pro | 貨物明細件数: ${items.length}件`;
  subTitleCell.font = { name: 'Meiryo', size: 10, color: { argb: '94A3B8' } };
  subTitleCell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: '1E293B' }, // Slate 800
  };
  subTitleCell.alignment = { vertical: 'middle', horizontal: 'center' };
  worksheet.getRow(2).height = 22;

  // Blank row
  worksheet.getRow(3).height = 12;

  // Table Header Row (Row 4)
  const headerTitles = [
    '明細番号 (#)',
    '個数 (QTY)',
    '梱包単位',
    '単体重量 (kg)',
    '総実重量 (kg)',
    '長さ L (cm)',
    '幅 W (cm)',
    '高さ H (cm)',
    '単体CBM (m³)',
    '総容積 CBM (m³)',
  ];

  const headerRow = worksheet.getRow(4);
  headerRow.height = 28;

  headerTitles.forEach((title, colIdx) => {
    const cell = headerRow.getCell(colIdx + 1);
    cell.value = title;
    cell.font = { name: 'Meiryo', size: 11, bold: true, color: { argb: 'FFFFFF' } };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: '1E3A8A' }, // Navy Blue Header
    };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      top: { style: 'medium', color: { argb: '0F172A' } },
      left: { style: 'thin', color: { argb: '334155' } },
      bottom: { style: 'medium', color: { argb: '0F172A' } },
      right: { style: 'thin', color: { argb: '334155' } },
    };
  });

  // Data Rows (Starting Row 5)
  let startRowIdx = 5;

  items.forEach((item, index) => {
    const row = worksheet.getRow(startRowIdx + index);
    row.height = 22;
    const isEven = index % 2 === 0;
    const bgArgb = isEven ? 'FFFFFF' : 'F8FAFC'; // Subtle alternating rows

    const values = [
      item.itemNo || index + 1,
      item.qty,
      item.unit,
      item.unitWeightKg,
      item.totalWeightKg,
      item.lengthCm,
      item.widthCm,
      item.heightCm,
      item.unitCbm,
      item.totalCbm,
    ];

    values.forEach((val, cIdx) => {
      const cell = row.getCell(cIdx + 1);
      cell.value = val;
      cell.font = { name: 'Meiryo', size: 10 };
      cell.border = thinBorder;
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: bgArgb },
      };

      // Alignment & Number Formatting
      if (cIdx === 0 || cIdx === 2) {
        // Item No & Unit -> Centered
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      } else if (cIdx === 1) {
        // Qty -> Centered / Right
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
        cell.numFmt = '#,##0';
      } else if (cIdx >= 3 && cIdx <= 7) {
        // Weights & Dimensions -> Right aligned
        cell.alignment = { vertical: 'middle', horizontal: 'right' };
        cell.numFmt = '#,##0.0';
      } else if (cIdx === 8) {
        // Unit CBM
        cell.alignment = { vertical: 'middle', horizontal: 'right' };
        cell.numFmt = '0.0000';
      } else if (cIdx === 9) {
        // Total CBM
        cell.alignment = { vertical: 'middle', horizontal: 'right' };
        cell.numFmt = '0.000';
        cell.font = { name: 'Meiryo', size: 10, bold: true, color: { argb: '1E40AF' } };
      }
    });
  });

  const totalRowIdx = startRowIdx + items.length;
  const totalRow = worksheet.getRow(totalRowIdx);
  totalRow.height = 26;

  // Total Summary Row
  const totalBorder: Partial<ExcelJS.Borders> = {
    top: { style: 'thin', color: { argb: '0F172A' } },
    left: { style: 'thin', color: { argb: 'CBD5E1' } },
    bottom: { style: 'double', color: { argb: '0F172A' } },
    right: { style: 'thin', color: { argb: 'CBD5E1' } },
  };

  const totalFill: ExcelJS.Fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'E0F2FE' }, // Ice Blue Highlight
  };

  const totalValues = [
    'TOTAL (合計)',
    summary.totalQty,
    '-',
    '-',
    summary.totalGrossWeightKg,
    '-',
    '-',
    '-',
    '-',
    summary.totalCbm,
  ];

  totalValues.forEach((val, cIdx) => {
    const cell = totalRow.getCell(cIdx + 1);
    cell.value = val;
    cell.font = { name: 'Meiryo', size: 11, bold: true, color: { argb: '0F172A' } };
    cell.border = totalBorder;
    cell.fill = totalFill;

    if (cIdx === 0 || cIdx === 2 || (cIdx >= 5 && cIdx <= 8)) {
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
    } else if (cIdx === 1) {
      cell.alignment = { vertical: 'middle', horizontal: 'center' };
      cell.numFmt = '#,##0';
    } else if (cIdx === 4) {
      cell.alignment = { vertical: 'middle', horizontal: 'right' };
      cell.numFmt = '#,##0.0';
    } else if (cIdx === 9) {
      cell.alignment = { vertical: 'middle', horizontal: 'right' };
      cell.numFmt = '0.000';
    }
  });

  // Footer Info Block (Row totalRowIdx + 2)
  const metaRowIdx = totalRowIdx + 2;
  worksheet.mergeCells(`A${metaRowIdx}:J${metaRowIdx}`);
  const metaCell = worksheet.getCell(`A${metaRowIdx}`);
  metaCell.value = `【出荷集計サマリー】 海上Revenue Ton: ${summary.oceanRevenueTon.toFixed(3)} R/T | 推奨コンテナ: ${summary.containerAdvice.recommendedType} (${summary.containerAdvice.fillPercentage}% 充填率) | 航空換算係数: 1m³ = 166.67kg`;
  metaCell.font = { name: 'Meiryo', size: 10, italic: true, color: { argb: '475569' } };
  metaCell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'F1F5F9' },
  };
  metaCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  worksheet.getRow(metaRowIdx).height = 24;

  // Generate buffer & download
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `PackingList_${new Date().toISOString().slice(0, 10)}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}
