import type { Timestamp } from 'firebase/firestore';
import type { Product } from '../types/inventory';

export function formatThaiDateTime(ts?: Timestamp | null): string {
  if (!ts || typeof ts.toDate !== 'function') return 'กำลังซิงค์...';
  const date = ts.toDate();
  return new Intl.DateTimeFormat('th-TH', {
    day: '2-digit',
    month: 'short',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatCurrencyTHB(value: number): string {
  return new Intl.NumberFormat('th-TH', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value);
}

export function exportProductsCsv(products: Product[]): void {
  const headers = [
    'SKU',
    'Barcode',
    'ชื่อสินค้า',
    'หมวดหมู่',
    'ตำแหน่งจัดเก็บ',
    'คงเหลือ',
    'หน่วย',
    'จุดแจ้งเตือนต่ำ',
    'ราคาต่อหน่วย',
    'มูลค่ารวม',
  ];

  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = products.map((p) =>
    [
      p.sku,
      p.barcode,
      p.name,
      p.category,
      p.location,
      p.quantity,
      p.unit,
      p.minStock,
      p.unitPrice,
      p.quantity * p.unitPrice,
    ]
      .map(escapeCell)
      .join(',')
  );

  const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `klangflow-inventory-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
