import { useState } from 'react';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Database,
  PackagePlus,
  ScanBarcode,
} from 'lucide-react';
import {
  getStockHealth,
  type MovementType,
  type Product,
  type StockMovement,
} from '../types/inventory';
import { formatCurrencyTHB, formatThaiDateTime } from '../utils/formatters';

interface DashboardViewProps {
  products: Product[];
  movements: StockMovement[];
  loading: boolean;
  onOpenScanner: () => void;
  onOpenAddProduct: () => void;
  onQuickMovement: (product: Product, type: MovementType) => void;
  onSeedSampleData: () => Promise<void>;
  onNavigateTab: (tab: 'products' | 'terminal' | 'movements') => void;
}

export function DashboardView({
  products,
  movements,
  loading,
  onOpenScanner,
  onOpenAddProduct,
  onQuickMovement,
  onSeedSampleData,
  onNavigateTab,
}: DashboardViewProps) {
  const [seeding, setSeeding] = useState(false);

  const totalSkus = products.length;
  const totalUnits = products.reduce((acc, p) => acc + p.quantity, 0);
  const totalValue = products.reduce((acc, p) => acc + p.quantity * p.unitPrice, 0);
  const alertProducts = products.filter((p) => getStockHealth(p) !== 'normal');
  const outCount = products.filter((p) => getStockHealth(p) === 'out').length;
  const lowCount = products.filter((p) => getStockHealth(p) === 'low').length;

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await onSeedSampleData();
    } finally {
      setSeeding(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-white border border-slate-200 rounded-xl p-5 h-28 animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl h-80 animate-pulse" />
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl h-80 animate-pulse" />
        </div>
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-2xl mx-auto my-8 space-y-5">
        <div className="space-y-2">
          <h2 className="font-display text-xl font-bold text-slate-900">
            คลังสินค้ายังไม่มีรายการสินค้า
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            เริ่มต้นโดยการเพิ่มสินค้าชิ้นแรกด้วยตนเอง สแกนบาร์โค้ดเพื่อสร้างรายการ
            หรือนำเข้าชุดข้อมูลตัวอย่างเพื่อทดลองระบบทันที
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onOpenAddProduct}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
          >
            <PackagePlus className="w-4 h-4" />
            เพิ่มสินค้าชิ้นแรก
          </button>
          <button
            type="button"
            onClick={onOpenScanner}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <ScanBarcode className="w-4 h-4" />
            สแกน Barcode / QR
          </button>
          <button
            type="button"
            onClick={handleSeed}
            disabled={seeding}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
          >
            <Database className="w-4 h-4" />
            {seeding ? 'กำลังนำเข้าข้อมูล...' : 'นำเข้าข้อมูลตัวอย่าง (6 รายการ)'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 4-column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">รายการสินค้าทั้งหมด</p>
          <p className="text-3xl font-bold font-mono tabular-nums text-slate-900 mt-2">
            {totalSkus.toLocaleString('th-TH')}
          </p>
          <p className="text-xs text-slate-500 mt-1">SKU ที่ใช้งานในคลังหลัก</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">จำนวนคงเหลือรวม</p>
          <p className="text-3xl font-bold font-mono tabular-nums text-slate-900 mt-2">
            {totalUnits.toLocaleString('th-TH')}
          </p>
          <p className="text-xs text-slate-500 mt-1">หน่วยนับรวมทุกหมวดหมู่</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">มูลค่าสินค้าคงคลัง</p>
          <p className="text-3xl font-bold font-mono tabular-nums text-slate-900 mt-2">
            ฿{formatCurrencyTHB(totalValue)}
          </p>
          <p className="text-xs text-slate-500 mt-1">คำนวณจากยอดคงเหลือล่าสุด</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">สินค้าต้องเติมสต็อก</p>
          <p
            className={`text-3xl font-bold font-mono tabular-nums mt-2 ${
              alertProducts.length > 0 ? 'text-amber-600' : 'text-emerald-600'
            }`}
          >
            {alertProducts.length.toLocaleString('th-TH')}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            หมดสต็อก {outCount} · ใกล้หมด {lowCount}
          </p>
        </div>
      </div>

      {/* Main 2-column operational feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Low / Out of stock alerts */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <h2 className="text-sm font-semibold text-slate-900">รายการแจ้งเตือนสต็อกต่ำ</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('products')}
              className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
            >
              ดูสินค้าทั้งหมด
            </button>
          </div>

          <div className="divide-y divide-slate-100 flex-1">
            {alertProducts.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                สินค้าทุกรายการมีจำนวนคงเหลืออยู่ในระดับปกติ
              </div>
            ) : (
              alertProducts.slice(0, 6).map((item) => {
                const health = getStockHealth(item);
                return (
                  <div
                    key={item.id}
                    className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{item.name}</p>
                      <p className="text-xs text-slate-500 font-mono mt-0.5">
                        {item.sku} · {item.location} · ขั้นต่ำ {item.minStock} {item.unit}
                      </p>
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-right">
                        <p
                          className={`text-sm font-bold font-mono tabular-nums ${
                            health === 'out' ? 'text-red-600' : 'text-amber-600'
                          }`}
                        >
                          {item.quantity.toLocaleString('th-TH')} {item.unit}
                        </p>
                        <p
                          className={`text-[11px] font-medium ${
                            health === 'out' ? 'text-red-600' : 'text-amber-600'
                          }`}
                        >
                          {health === 'out' ? 'หมดสต็อก' : 'ใกล้หมด'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onQuickMovement(item, 'IN')}
                        className="px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors whitespace-nowrap"
                      >
                        รับเข้า
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Right: Recent Real-time Movements */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl flex flex-col">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <h2 className="text-sm font-semibold text-slate-900">
              ความเคลื่อนไหวล่าสุด (Real-time)
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('movements')}
              className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
            >
              ดูประวัติทั้งหมด
            </button>
          </div>

          <div className="divide-y divide-slate-100 flex-1">
            {movements.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                ยังไม่มีประวัติการรับเข้าหรือเบิกจ่ายสินค้า
              </div>
            ) : (
              movements.slice(0, 7).map((mov) => (
                <div
                  key={mov.id}
                  className="px-5 py-3 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="mt-0.5 shrink-0">
                      {mov.type === 'IN' ? (
                        <ArrowDownToLine className="w-4 h-4 text-emerald-600" />
                      ) : mov.type === 'OUT' ? (
                        <ArrowUpFromLine className="w-4 h-4 text-red-600" />
                      ) : (
                        <span className="inline-block w-4 text-center text-xs font-mono font-bold text-blue-700">
                          ±
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {mov.productName}
                      </p>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        {mov.staffName} · {formatThaiDateTime(mov.createdAt)}
                        {mov.reference ? ` · ${mov.reference}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`text-sm font-bold font-mono tabular-nums ${
                        mov.delta > 0 ? 'text-emerald-600' : 'text-red-600'
                      }`}
                    >
                      {mov.delta > 0 ? `+${mov.delta}` : mov.delta} {mov.unit}
                    </p>
                    <p className="text-[11px] font-mono tabular-nums text-slate-500">
                      คงเหลือ {mov.afterQty.toLocaleString('th-TH')}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
