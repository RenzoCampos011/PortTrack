import * as XLSX from 'xlsx';
import { BLRecord } from '@/types/bl';

export function exportToExcel(data: BLRecord[]) {
  const worksheetData = data.map((record) => ({
    'Número de BL': record.bl_number,
    'Naviera': record.carrier_name,
    'ETA': new Date(record.eta).toLocaleString('es-ES', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }),
    'Estado': record.status,
    'Creado': new Date(record.created_at).toLocaleString('es-ES', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }),
  }));

  const worksheet = XLSX.utils.json_to_sheet(worksheetData);

  // Auto-size columns
  const colWidths = Object.keys(worksheetData[0] || {}).map((key) => ({
    wch: Math.max(
      key.length,
      ...worksheetData.map((row) => String(row[key as keyof typeof row]).length)
    ) + 2,
  }));
  worksheet['!cols'] = colWidths;

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Historial BL');

  XLSX.writeFile(workbook, `historial_bl_${new Date().toISOString().slice(0, 10)}.xlsx`);
}
