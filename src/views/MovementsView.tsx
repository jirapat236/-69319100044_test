import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { MovementType, StockMovement } from '../types/inventory';
import { formatThaiDateTime } from '../utils/formatters';

interface MovementsViewProps {
  movements: StockMovement[];
}

export function MovementsView({ movements }: MovementsViewProps) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | MovementType>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return movements.filter((m) => {
      if (typeFilter !== 'all' && m.type !== typeFilter) return false;
      if (!q) return true;
      return (
        m.productName.toLowerCase().includes(q) ||
        m.sku.toLowerCase().includes(q) ||
        m.barcode.toLowerCase().includes(q) ||
        m.staffName.toLowerCase().includes(q) ||
        (m.reference || '').toLowerCase().includes(q) ||
        (m.note || '').toLowerCase().includes(q)
      );
    });
  }, [movements, search, typeFilter]);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ค้นหาชื่อสินค้า, SKU, เลขที่เอกสาร, ชื่อพนักงาน..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
          {(
            [
              { id: 'all', label: 'ทั้งหมด' },
              { id: 'IN', label: 'รับเข้า (IN)' },
              { id: 'OUT', label: 'เบิกจ่าย (OUT)' },
              { id: 'ADJUST', label: 'ตรวจนับ (ADJ)' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTypeFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                typeFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">วัน-เวลา</th>
                <th className="py-3 px-4">ประเภท</th>
                <th className="py-3 px-4">สินค้า (SKU)</th>
                <th className="py-3 px-4 text-right">จำนวนเปลี่ยนแปลง</th>
                <th className="py-3 px-4 text-right">ก่อน → หลัง</th>
                <th className="py-3 px-4">เอกสารอ้างอิง / หมายเหตุ</th>
                <th className="py-3 px-4">ผู้บันทึก</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 px-4 text-center text-slate-500">
                    ไม่พบประวัติความเคลื่อนไหวที่ตรงกับเงื่อนไข
                  </td>
                </tr>
              ) : (
                filtered.map((mov) => (
                  <tr key={mov.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                      {formatThaiDateTime(mov.createdAt)}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold ${
                          mov.type === 'IN'
                            ? 'text-emerald-700'
                            : mov.type === 'OUT'
                              ? 'text-red-600'
                              : 'text-blue-700'
                        }`}
                      >
                        {mov.type === 'IN'
                          ? 'รับเข้า'
                          : mov.type === 'OUT'
                            ? 'เบิกจ่าย'
                            : 'ตรวจนับ'}
                      </span>
                    </td>

                    <td className="py-3 px-4 max-w-xs">
                      <div className="font-medium text-slate-900 truncate">{mov.productName}</div>
                      <div className="font-mono text-[11px] text-slate-500">{mov.sku}</div>
                    </td>

                    <td
                      className={`py-3 px-4 text-right font-mono tabular-nums font-bold whitespace-nowrap ${
                        mov.delta > 0 ? 'text-emerald-600' : 'text-red-600'
                      }`}
                    >
                      {mov.delta > 0 ? `+${mov.delta}` : mov.delta} {mov.unit}
                    </td>

                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                      {mov.beforeQty.toLocaleString('th-TH')} →{' '}
                      <span className="font-semibold text-slate-900">
                        {mov.afterQty.toLocaleString('th-TH')}
                      </span>
                    </td>

                    <td className="py-3 px-4 text-xs text-slate-600 max-w-xs">
                      {mov.reference && (
                        <span className="font-mono text-slate-900 mr-2">{mov.reference}</span>
                      )}
                      <span className="text-slate-500">{mov.note || (!mov.reference ? '—' : '')}</span>
                    </td>

                    <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                      {mov.staffName}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
