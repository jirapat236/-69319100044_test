import { useEffect, useState, type FormEvent } from 'react';
import { ArrowDownToLine, ArrowUpFromLine, SlidersHorizontal, X } from 'lucide-react';
import { BLUEPRINT_LIMITS, type MovementType, type Product } from '../types/inventory';

interface MovementModalProps {
  open: boolean;
  product: Product | null;
  initialType: MovementType;
  onClose: () => void;
  onSubmit: (params: {
    productId: string;
    type: MovementType;
    amount: number;
    reference?: string;
    note?: string;
  }) => Promise<void>;
}

export function MovementModal({
  open,
  product,
  initialType,
  onClose,
  onSubmit,
}: MovementModalProps) {
  const [type, setType] = useState<MovementType>(initialType);
  const [amount, setAmount] = useState('1');
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !product) return;
    setType(initialType);
    setAmount(initialType === 'ADJUST' ? String(product.quantity) : '1');
    setReference('');
    setNote('');
    setError(null);
  }, [open, product, initialType]);

  if (!open || !product) return null;

  const numericAmount = Number(amount);
  const isValidAmount = Number.isFinite(numericAmount) && numericAmount >= 0;
  let previewAfter = product.quantity;
  if (isValidAmount) {
    if (type === 'IN') previewAfter = product.quantity + numericAmount;
    else if (type === 'OUT') previewAfter = product.quantity - numericAmount;
    else previewAfter = numericAmount;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isValidAmount) {
      setError('กรุณาระบุจำนวนที่ถูกต้อง');
      return;
    }
    if ((type === 'IN' || type === 'OUT') && numericAmount <= 0) {
      setError('จำนวนต้องมากกว่า 0');
      return;
    }
    if (type === 'OUT' && previewAfter < 0) {
      setError(`สต็อกไม่เพียงพอสำหรับเบิกจ่าย (คงเหลือ ${product.quantity} ${product.unit})`);
      return;
    }
    if (type === 'ADJUST' && numericAmount === product.quantity) {
      setError('จำนวนใหม่เท่ากับจำนวนคงเหลือเดิม');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        productId: product.id,
        type,
        amount: numericAmount,
        reference: reference.trim(),
        note: note.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถบันทึกรายการได้');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">บันทึกรับเข้า / เบิกจ่ายสินค้า</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-mono text-slate-500">
                {product.sku} · {product.location}
              </p>
              <p className="text-sm font-semibold text-slate-900 truncate mt-0.5">
                {product.name}
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-xs text-slate-500">คงเหลือปัจจุบัน</p>
              <p className="text-lg font-bold font-mono tabular-nums text-slate-900">
                {product.quantity.toLocaleString('th-TH')} {product.unit}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setType('IN');
                setAmount('1');
                setError(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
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
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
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
                setAmount(String(product.quantity));
                setError(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                type === 'ADJUST'
                  ? 'bg-white text-blue-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4 shrink-0" />
              ตรวจนับ (ADJ)
            </button>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg p-3">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {type === 'IN'
                  ? `จำนวนที่รับเข้า (${product.unit})`
                  : type === 'OUT'
                    ? `จำนวนที่เบิกจ่าย (${product.unit})`
                    : `ยอดตรวจนับจริง (${product.unit})`}
              </label>
              <input
                type="number"
                required
                min={type === 'ADJUST' ? 0 : 1}
                max={BLUEPRINT_LIMITS.quantityMax}
                step="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3.5 py-2 text-base font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5 flex flex-col justify-center">
              <span className="text-xs text-slate-500">ยอดคงเหลือหลังทำรายการ</span>
              <span
                className={`text-lg font-bold font-mono tabular-nums ${
                  previewAfter < 0
                    ? 'text-red-600'
                    : previewAfter <= product.minStock
                      ? 'text-amber-600'
                      : 'text-slate-900'
                }`}
              >
                {previewAfter.toLocaleString('th-TH')} {product.unit}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              เลขที่เอกสารอ้างอิง (PO / SO / ใบเบิก)
            </label>
            <input
              type="text"
              maxLength={BLUEPRINT_LIMITS.reference.max}
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="เช่น PO-2026-089 หรือ แผนกแพ็คสินค้า"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">หมายเหตุ</label>
            <input
              type="text"
              maxLength={BLUEPRINT_LIMITS.movementNote.max}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="รายละเอียดเพิ่มเติม (ถ้ามี)"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={submitting || previewAfter < 0}
              className="px-5 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
            >
              {submitting ? 'กำลังบันทึก...' : 'ยืนยันทำรายการ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
