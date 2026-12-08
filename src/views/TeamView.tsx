import { useState } from 'react';
import { Shield } from 'lucide-react';
import type { StaffDirectoryEntry, StaffProfile, UserRole } from '../types/inventory';
import { formatThaiDateTime } from '../utils/formatters';

interface TeamViewProps {
  currentProfile: StaffProfile;
  staffList: StaffDirectoryEntry[];
  onChangeRole: (uid: string, role: UserRole) => Promise<void>;
}

export function TeamView({ currentProfile, staffList, onChangeRole }: TeamViewProps) {
  const [updatingUid, setUpdatingUid] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const isAdmin = currentProfile.role === 'admin';

  const handleRoleChange = async (uid: string, role: UserRole) => {
    setError(null);
    setUpdatingUid(uid);
    try {
      await onChangeRole(uid, role);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถเปลี่ยนสิทธิ์ผู้ใช้ได้');
    } finally {
      setUpdatingUid(null);
    }
  };

  return (
    <div className="max-w-4xl space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">รายชื่อพนักงานคลังสินค้า</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            พนักงานทุกคนที่เข้าสู่ระบบด้วย Gmail สามารถดูและอัปเดตสต็อกพร้อมกันแบบ Real-time
          </p>
        </div>
        <div className="text-xs text-slate-600 flex items-center gap-1.5 shrink-0">
          <Shield className="w-4 h-4 text-blue-700" />
          <span>สิทธิ์ของคุณ: {isAdmin ? 'ผู้ดูแลระบบ (Admin)' : 'พนักงานคลัง (Staff)'}</span>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg p-3">
          {error}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="divide-y divide-slate-100">
          {staffList.map((member) => {
            const isSelf = member.uid === currentProfile.uid;
            const initial = member.displayName.charAt(0).toUpperCase();

            return (
              <div
                key={member.uid}
                className="px-5 py-4 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {member.photoURL ? (
                    <img
                      src={member.photoURL}
                      alt={member.displayName}
                      referrerPolicy="no-referrer"
                      className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-slate-200 text-slate-700 font-semibold text-sm flex items-center justify-center shrink-0">
                      {initial}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {member.displayName}
                      {isSelf ? ' (คุณ)' : ''}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      อัปเดตล่าสุด {formatThaiDateTime(member.updatedAt)}
                    </p>
                  </div>
                </div>

                <div className="shrink-0">
                  {isAdmin && !isSelf ? (
                    <select
                      value={member.role}
                      disabled={updatingUid === member.uid}
                      onChange={(e) => handleRoleChange(member.uid, e.target.value as UserRole)}
                      className="px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      <option value="staff">พนักงานคลัง (Staff)</option>
                      <option value="admin">ผู้ดูแลระบบ (Admin)</option>
                    </select>
                  ) : (
                    <span
                      className={`text-xs font-semibold ${
                        member.role === 'admin' ? 'text-blue-700' : 'text-slate-600'
                      }`}
                    >
                      {member.role === 'admin' ? 'ผู้ดูแลระบบ (Admin)' : 'พนักงานคลัง (Staff)'}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
