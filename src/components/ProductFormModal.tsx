import { useEffect, useState, type FormEvent } from 'react';
import { RefreshCw, X } from 'lucide-react';
import {
  BLUEPRINT_LIMITS,
  validateProductInput,
  type Product,
  type ProductFormInput,
} from '../types/inventory';

interface ProductFormModalProps {
  open: boolean;
  editingProduct: Product | null;
  initialBarcode?: string;
  existingProducts: Product[];
  onClose: () => void;
  onSubmit: (input: ProductFormInput, editingId?: string) => Promise<void>;
}

const DEFAULT_CATEGORIES = [
  'อุปกรณ์คลังสินค้า',
  'บรรจุภัณฑ์',
  'วัสดุสิ้นเปลือง',
  'อิเล็กทรอนิกส์',
  'อุปกรณ์เซฟตี้',
  'อะไหล่และเครื่องมือ',
  'สินค้าทั่วไป',
];

export function ProductFormModal({
  open,
  editingProduct,
  initialBarcode,
  existingProducts,
  onClose,
  onSubmit,
}: ProductFormModalProps) {
  const [sku, setSku] = useState('');
  const [barcode, setBarcode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState(DEFAULT_CATEGORIES[0]);
  const [unit, setUnit] = useState('ชิ้น');
  const [location, setLocation] = useState('Zone A-01');
  const [quantity, setQuantity] = useState('0');
  const [minStock, setMinStock] = useState('10');
  const [unitPrice, setUnitPrice] = useState('0');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingProduct) {
      setSku(editingProduct.sku);
      setBarcode(editingProduct.barcode);
      setName(editingProduct.name);
      setCategory(editingProduct.category);
      setUnit(editingProduct.unit);
      setLocation(editingProduct.location);
      setQuantity(String(editingProduct.quantity));
      setMinStock(String(editingProduct.minStock));
      setUnitPrice(String(editingProduct.unitPrice));
      setNotes(editingProduct.notes || '');
    } else {
      const randNum = Math.floor(1000 + Math.random() * 9000);
      setSku(`SKU-${randNum}`);
      setBarcode(initialBarcode || `885${Date.now().toString().slice(-10)}`);
      setName('');
      setCategory(DEFAULT_CATEGORIES[0]);
      setUnit('ชิ้น');
      setLocation('Zone A-01');
      setQuantity('0');
      setMinStock('10');
      setUnitPrice('0');
      setNotes('');
    }
  }, [open, editingProduct, initialBarcode]);

  if (!open) return null;

  const generateRandomBarcode = () => {
    setBarcode(`885${Date.now().toString().slice(-10)}`);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const payload: ProductFormInput = {
      sku: sku.trim(),
      barcode: barcode.trim(),
      name: name.trim(),
      category: category.trim(),
      unit: unit.trim(),
      location: location.trim(),
      quantity: Number(quantity),
      minStock: Number(minStock),
      unitPrice: Number(unitPrice),
      notes: notes.trim(),
    };

    const validationMsg = validateProductInput(payload, {
      checkInitialQty: !editingProduct,
    });
    if (validationMsg) {
      setError(validationMsg);
      return;
    }

    const duplicate = existingProducts.find(
      (p) =>
        p.id !== editingProduct?.id &&
        (p.sku.toLowerCase() === payload.sku.toLowerCase() ||
          p.barcode.toLowerCase() === payload.barcode.toLowerCase())
    );
    if (duplicate) {
      setError(`รหัส SKU หรือ Barcode ซ้ำกับสินค้า "${duplicate.name}" ที่มีอยู่ในคลังแล้ว`);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(payload, editingProduct?.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถบันทึกข้อมูลสินค้าได้');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 shrink-0">
          <h2 className="text-base font-semibold text-slate-900">
            {editingProduct ? 'แก้ไขข้อมูลสินค้า' : 'เพิ่มสินค้าใหม่เข้าคลัง'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-5">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg p-3">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                รหัสสินค้า (SKU)
              </label>
              <input
                type="text"
                required
                maxLength={BLUEPRINT_LIMITS.sku.max}
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="เช่น ELC-1001"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                รหัส Barcode / QR Code
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.barcode.max}
                  value={barcode}
                  onChange={(e) => setBarcode(e.target.value)}
                  placeholder="เช่น 8851234001011"
                  className="flex-1 px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  type="button"
                  onClick={generateRandomBarcode}
                  title="สุ่มรหัส Barcode"
                  className="px-3 py-2 text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors shrink-0"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">ชื่อสินค้า</label>
            <input
              type="text"
              required
              maxLength={BLUEPRINT_LIMITS.name.max}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="ระบุชื่อสินค้าและรุ่น/ขนาด"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">หมวดหมู่</label>
              <input
                type="text"
                list="warehouse-categories"
                required
                maxLength={BLUEPRINT_LIMITS.category.max}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <datalist id="warehouse-categories">
                {DEFAULT_CATEGORIES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">หน่วยนับ</label>
              <input
                type="text"
                required
                maxLength={BLUEPRINT_LIMITS.unit.max}
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="ชิ้น, กล่อง, ม้วน"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                ตำแหน่งจัดเก็บ (Location)
              </label>
              <input
                type="text"
                required
                maxLength={BLUEPRINT_LIMITS.location.max}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="เช่น Zone A-01"
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {editingProduct ? 'จำนวนคงเหลือปัจจุบัน' : 'จำนวนตั้งต้น'}
              </label>
              <input
                type="number"
                min={0}
                max={BLUEPRINT_LIMITS.quantityMax}
                step="1"
                disabled={Boolean(editingProduct)}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              {editingProduct && (
                <p className="text-[11px] text-slate-500 mt-1">
                  ใช้เมนู รับเข้า/เบิกจ่าย เพื่อปรับยอดสต็อก
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                จุดแจ้งเตือนสต็อกต่ำ (Min)
              </label>
              <input
                type="number"
                min={0}
                max={BLUEPRINT_LIMITS.quantityMax}
                step="1"
                required
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                ราคาต่อหน่วย (บาท)
              </label>
              <input
                type="number"
                min={0}
                max={BLUEPRINT_LIMITS.priceMax}
                step="0.01"
                required
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              หมายเหตุเพิ่มเติม
            </label>
            <textarea
              rows={2}
              maxLength={BLUEPRINT_LIMITS.notes.max}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="รายละเอียดซัพพลายเออร์ เงื่อนไขการจัดเก็บ ฯลฯ"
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
              disabled={submitting}
              className="px-5 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
            >
              {submitting ? 'กำลังบันทึก...' : editingProduct ? 'บันทึกการแก้ไข' : 'เพิ่มสินค้า'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
