import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Printer, X } from 'lucide-react';
import type { Product } from '../types/inventory';

interface QrLabelModalProps {
  product: Product | null;
  onClose: () => void;
}

export function QrLabelModal({ product, onClose }: QrLabelModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    if (!product) return;
    let cancelled = false;
    QRCode.toDataURL(product.barcode, {
      width: 220,
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });

    return () => {
      cancelled = true;
    };
  }, [product]);

  if (!product) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">ป้ายรหัสสินค้า (QR Label)</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          <div
            id="printable-label-area"
            className="border border-slate-300 rounded-lg p-5 bg-white flex flex-col items-center text-center space-y-3"
          >
            <p className="text-xs font-mono text-slate-500">
              SKU: {product.sku} · {product.location}
            </p>
            <h3 className="text-base font-semibold text-slate-900 leading-snug">{product.name}</h3>
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR Code สำหรับ ${product.barcode}`}
                className="w-44 h-44 object-contain"
              />
            ) : (
              <div className="w-44 h-44 bg-slate-100 rounded-lg flex items-center justify-center text-xs text-slate-500">
                กำลังสร้าง QR Code...
              </div>
            )}
            <p className="font-mono text-sm font-semibold tracking-wider text-slate-900">
              {product.barcode}
            </p>
          </div>
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            ปิด
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            พิมพ์สติ๊กเกอร์
          </button>
        </div>
      </div>
    </div>
  );
}
