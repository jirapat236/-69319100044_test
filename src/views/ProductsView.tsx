import { useMemo, useState } from 'react';
import {
  ArrowDownUp,
  Download,
  Pencil,
  Plus,
  QrCode,
  Search,
  Trash2,
} from 'lucide-react';
import {
  getStockHealth,
  type MovementType,
  type Product,
  type StockHealth,
} from '../types/inventory';
import { exportProductsCsv, formatCurrencyTHB } from '../utils/formatters';

interface ProductsViewProps {
  products: Product[];
  isAdmin: boolean;
  onAddProduct: () => void;
  onEditProduct: (product: Product) => void;
  onDeleteProduct: (product: Product) => Promise<void>;
  onQuickMovement: (product: Product, type: MovementType) => void;
  onShowQrLabel: (product: Product) => void;
}

export function ProductsView({
  products,
  isAdmin,
  onAddProduct,
  onEditProduct,
  onDeleteProduct,
  onQuickMovement,
  onShowQrLabel,
}: ProductsViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [healthFilter, setHealthFilter] = useState<'all' | StockHealth>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const categories = useMemo(() => {
    const set = new Set(products.map((p) => p.category));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (healthFilter !== 'all' && getStockHealth(p) !== healthFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q)
      );
    });
  }, [products, search, categoryFilter, healthFilter]);

  const handleConfirmDelete = async (product: Product) => {
    setDeleting(true);
    try {
      await onDeleteProduct(product);
      setConfirmDeleteId(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Workspace Filter & Action Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหาชื่อสินค้า, SKU, Barcode, ตำแหน่ง..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="all">ทุกหมวดหมู่</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: 'all', label: 'ทั้งหมด' },
                { id: 'normal', label: 'ปกติ' },
                { id: 'low', label: 'ใกล้หมด' },
                { id: 'out', label: 'หมดสต็อก' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setHealthFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  healthFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => exportProductsCsv(filteredProducts)}
            disabled={filteredProducts.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            ส่งออก CSV
          </button>
          <button
            type="button"
            onClick={onAddProduct}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            เพิ่มสินค้า
          </button>
        </div>
      </div>

      {/* High-Density Inventory Data Grid */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">SKU / Barcode</th>
                <th className="py-3 px-4">สินค้าและหมวดหมู่</th>
                <th className="py-3 px-4">ตำแหน่ง</th>
                <th className="py-3 px-4 text-right">คงเหลือ</th>
                <th className="py-3 px-4 text-right">จุดเตือนต่ำ</th>
                <th className="py-3 px-4 text-right">ราคา/หน่วย</th>
                <th className="py-3 px-4">สถานะ</th>
                <th className="py-3 px-4 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 px-4 text-center text-slate-500">
                    ไม่พบรายการสินค้าที่ตรงกับเงื่อนไขการค้นหา
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product) => {
                  const health = getStockHealth(product);
                  const isConfirmingDelete = confirmDeleteId === product.id;

                  return (
                    <tr
                      key={product.id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3 px-4 align-middle">
                        <div className="font-mono text-xs font-semibold text-slate-900">
                          {product.sku}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500 mt-0.5">
                          {product.barcode}
                        </div>
                      </td>

                      <td className="py-3 px-4 align-middle max-w-xs">
                        <div className="font-medium text-slate-900 truncate">
                          {product.name}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {product.category} · อัปเดตโดย {product.updatedByName}
                        </div>
                      </td>

                      <td className="py-3 px-4 align-middle font-mono text-xs text-slate-700 whitespace-nowrap">
                        {product.location}
                      </td>

                      <td className="py-3 px-4 align-middle text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                        {product.quantity.toLocaleString('th-TH')}{' '}
                        <span className="font-sans text-xs font-normal text-slate-500">
                          {product.unit}
                        </span>
                      </td>

                      <td className="py-3 px-4 align-middle text-right font-mono tabular-nums text-xs text-slate-500 whitespace-nowrap">
                        {product.minStock.toLocaleString('th-TH')}
                      </td>

                      <td className="py-3 px-4 align-middle text-right font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                        ฿{formatCurrencyTHB(product.unitPrice)}
                      </td>

                      <td className="py-3 px-4 align-middle whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold ${
                            health === 'out'
                              ? 'text-red-600'
                              : health === 'low'
                                ? 'text-amber-600'
                                : 'text-emerald-600'
                          }`}
                        >
                          {health === 'out'
                            ? 'หมดสต็อก'
                            : health === 'low'
                              ? 'ใกล้หมด'
                              : 'ปกติ'}
                        </span>
                      </td>

                      <td className="py-3 px-4 align-middle text-right whitespace-nowrap">
                        {isConfirmingDelete ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={deleting}
                              onClick={() => handleConfirmDelete(product)}
                              className="px-2.5 py-1 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded-md transition-colors"
                            >
                              ยืนยันลบ
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900"
                            >
                              ยกเลิก
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onQuickMovement(product, 'IN')}
                              title="รับเข้า / เบิกจ่าย"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors"
                            >
                              <ArrowDownUp className="w-3.5 h-3.5" />
                              เคลื่อนไหว
                            </button>
                            <button
                              type="button"
                              onClick={() => onShowQrLabel(product)}
                              title="พิมพ์ป้าย QR Code"
                              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                            >
                              <QrCode className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onEditProduct(product)}
                              title="แก้ไขข้อมูล"
                              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(product.id)}
                                title="ลบสินค้า"
                                className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
