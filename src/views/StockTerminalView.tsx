import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  CheckCircle2,
  ScanBarcode,
  SlidersHorizontal,
} from 'lucide-react';
import { BLUEPRINT_LIMITS, type MovementType, type Product } from '../types/inventory';

interface StockTerminalViewProps {
  products: Product[];
  onOpenCameraScanner: () => void;
  onSubmitMovement: (params: {
    productId: string;
    type: MovementType;
    amount: number;
    reference?: string;
    note?: string;
  }) => Promise<{ beforeQty: number; afterQty: number }>;
}

export function StockTerminalView({
  products,
  onOpenCameraScanner,
  onSubmitMovement,
}: StockTerminalViewProps) {
  const [lookupInput, setLookupInput] = useState('');
  const [selectedId, setSelectedId] = useState<string>('');
  const [type, setType] = useState<MovementType>('IN');
  const [amount, setAmount] = useState('1');
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const selectedProduct = useMemo(() => {
    if (selectedId) {
      return products.find((p) => p.id === selectedId) || null;
    }
    return products[0] || null;
  }, [products, selectedId]);

  const handleBarcodeLookup = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    const q = lookupInput.trim().toLowerCase();
    if (!q) return;

    const match = products.find(
      (p) =>
        p.barcode.toLowerCase() === q ||
        p.sku.toLowerCase() === q ||
        p.name.toLowerCase().includes(q)
    );
    if (!match) {
      setError(`ไม่พบสินค้าที่ตรงกับรหัส "${lookupInput.trim()}"`);
      return;
    }
    setSelectedId(match.id);
    if (type === 'ADJUST') {
      setAmount(String(match.quantity));
    }
  };

  const numericAmount = Number(amount);
  const isValidAmount = Number.isFinite(numericAmount) && numericAmount >= 0;
  let previewAfter = selectedProduct?.quantity ?? 0;
  if (selectedProduct && isValidAmount) {
    if (type === 'IN') previewAfter = selectedProduct.quantity + numericAmount;
    else if (type === 'OUT') previewAfter = selectedProduct.quantity - numericAmount;
    else previewAfter = numericAmount;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    setError(null);
    setSuccessMsg(null);

    if (!isValidAmount) {
      setError('กรุณาระบุจำนวนที่ถูกต้อง');
      return;
    }
    if ((type === 'IN' || type === 'OUT') && numericAmount <= 0) {
      setError('จำนวนรับเข้าหรือเบิกจ่ายต้องมากกว่า 0');
      return;
    }
    if (type === 'OUT' && previewAfter < 0) {
      setError(`สต็อกไม่เพียงพอ (คงเหลือ ${selectedProduct.quantity} ${selectedProduct.unit})`);
      return;
    }
    if (type === 'ADJUST' && numericAmount === selectedProduct.quantity) {
      setError('ยอดตรวจนับใหม่เท่ากับยอดเดิม');
      return;
    }

    setSubmitting(true);
    try {
      const res = await onSubmitMovement({
        productId: selectedProduct.id,
        type,
        amount: numericAmount,
        reference: reference.trim(),
        note: note.trim(),
      });
      setSuccessMsg(
        `บันทึกสำเร็จ: ${selectedProduct.name} (${res.beforeQty.toLocaleString('th-TH')} -> ${res.afterQty.toLocaleString('th-TH')} ${selectedProduct.unit})`
      );
      setReference('');
      setNote('');
      if (type !== 'ADJUST') {
        setAmount('1');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถบันทึกข้อมูลได้');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      {/* Quick Barcode Lookup Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-sm font-semibold text-slate-900">
            ค้นหาสินค้าด้วยเครื่องยิง Barcode / SKU
          </h2>
          <button
            type="button"
            onClick={onOpenCameraScanner}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
          >
            <ScanBarcode className="w-4 h-4" />
            เปิดกล้องสแกน
          </button>
        </div>
        <form onSubmit={handleBarcodeLookup} className="flex gap-2">
          <input
            type="text"
            value={lookupInput}
            onChange={(e) => setLookupInput(e.target.value)}
            placeholder="ยิงบาร์โค้ด หรือพิมพ์รหัส SKU / ชื่อสินค้าแล้วกด Enter..."
            className="flex-1 px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <button
            type="submit"
            className="px-4 py-2.5 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            เลือกสินค้า
          </button>
        </form>
      </div>

      {/* Movement Form */}
      {products.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
          กรุณาเพิ่มสินค้าในหน้า "รายการสินค้า" ก่อนทำรายการรับเข้า-เบิกจ่าย
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-8">
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                เลือกสินค้าที่ต้องการทำรายการ
              </label>
              <select
                value={selectedProduct?.id || ''}
                onChange={(e) => {
                  setSelectedId(e.target.value);
                  setSuccessMsg(null);
                  setError(null);
                }}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    [{p.sku}] {p.name} — คงเหลือ {p.quantity.toLocaleString('th-TH')} {p.unit}
                  </option>
                ))}
              </select>
            </div>

            {selectedProduct && (
              <div className="md:col-span-4 bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 flex items-center justify-between">
                <span className="text-xs text-slate-500">คงเหลือปัจจุบัน</span>
                <span className="text-base font-bold font-mono tabular-nums text-slate-900">
                  {selectedProduct.quantity.toLocaleString('th-TH')} {selectedProduct.unit}
                </span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setType('IN');
                setAmount('1');
                setError(null);
              }}
              className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                type === 'IN'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowDownToLine className="w-4 h-4 shrink-0" />
              รับเข้า (IN)
            </button>
            <button
              type="button"
              onClick={() => {
                setType('OUT');
                setAmount('1');
                setError(null);
              }}
              className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                type === 'OUT'
                  ? 'bg-white text-red-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ArrowUpFromLine className="w-4 h-4 shrink-0" />
              เบิกจ่าย (OUT)
            </button>
            <button
              type="button"
              onClick={() => {
                setType('ADJUST');
                setAmount(String(selectedProduct?.quantity ?? 0));
                setError(null);
              }}
              className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                type === 'ADJUST'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4 shrink-0" />
              ปรับยอดตรวจนับ
            </button>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg p-3">
              {error}
            </div>
          )}

          {successMsg && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm rounded-lg p-3 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {type === 'IN'
                  ? `จำนวนที่รับเข้า (${selectedProduct?.unit || ''})`
                  : type === 'OUT'
                    ? `จำนวนที่เบิกจ่าย (${selectedProduct?.unit || ''})`
                    : `ยอดคงเหลือใหม่ (${selectedProduct?.unit || ''})`}
              </label>
              <input
                type="number"
                required
                min={type === 'ADJUST' ? 0 : 1}
                max={BLUEPRINT_LIMITS.quantityMax}
                step="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3.5 py-2.5 text-base font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                เลขที่อ้างอิง (PO / SO / ใบเบิก)
              </label>
              <input
                type="text"
                maxLength={BLUEPRINT_LIMITS.reference.max}
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder="เช่น PO-2026-102"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-2 flex flex-col justify-center">
              <span className="text-xs text-slate-500">ยอดหลังทำรายการ</span>
              <span
                className={`text-lg font-bold font-mono tabular-nums ${
                  previewAfter < 0 ? 'text-red-600' : 'text-slate-900'
                }`}
              >
                {previewAfter.toLocaleString('th-TH')} {selectedProduct?.unit}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">หมายเหตุ</label>
            <input
              type="text"
              maxLength={BLUEPRINT_LIMITS.movementNote.max}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="ระบุผู้เบิก ชื่อซัพพลายเออร์ หรือหมายเหตุประกอบ"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={submitting || !selectedProduct || previewAfter < 0}
              className="px-6 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
            >
              {submitting ? 'กำลังอัปเดต Real-time...' : 'บันทึกความเคลื่อนไหวสต็อก'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
