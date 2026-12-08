import { useState } from 'react';
import { ArrowRightLeft, Boxes, Check, Copy, ExternalLink, ScanBarcode, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { FIREBASE_PROJECT_ID } from '../lib/firebase';

export function LoginView() {
  const { signInWithGoogle, signingIn, authError, unauthorizedDomain } = useAuth();
  const [copied, setCopied] = useState(false);

  const handleCopyDomain = async () => {
    if (!unauthorizedDomain) return;
    try {
      await navigator.clipboard.writeText(unauthorizedDomain);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      <header className="w-full border-b border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <span className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            KlangFlow
          </span>
          <span className="text-xs font-mono text-slate-500 whitespace-nowrap shrink-0">
            Firebase: {FIREBASE_PROJECT_ID}
          </span>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
            <div className="space-y-3">
              <p className="text-sm font-medium text-blue-700">
                ระบบบริหารจัดการสต็อกและคลังสินค้าแบบเรียลไทม์
              </p>
              <h1
                className="font-display text-3xl sm:text-4xl font-bold text-slate-900 leading-tight"
                style={{ textWrap: 'balance' }}
              >
                เช็กสต็อก สแกนบาร์โค้ด และรับเข้า-เบิกจ่ายสินค้าได้พร้อมกันทั้งทีม
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                ศูนย์กลางข้อมูลสินค้าคงเหลือที่ซิงค์ยอดทันทีทุกอุปกรณ์ ลดความผิดพลาดจากการจดบันทึก
                พร้อมประวัติการเคลื่อนไหวครบทุกขั้นตอน
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                <Boxes className="w-5 h-5 text-blue-700" />
                <h2 className="text-sm font-semibold text-slate-900">ยอดคงเหลือ Real-time</h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  พนักงานทุกคนเห็นจำนวนสินค้าล่าสุดตรงกันทันทีเมื่อมีการเบิกหรือรับเข้า
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                <ScanBarcode className="w-5 h-5 text-blue-700" />
                <h2 className="text-sm font-semibold text-slate-900">สแกน Barcode / QR</h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  รองรับกล้องมือถือ เว็บแคม รูปภาพ และเครื่องยิงบาร์โค้ด USB
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                <ArrowRightLeft className="w-5 h-5 text-blue-700" />
                <h2 className="text-sm font-semibold text-slate-900">บันทึกเคลื่อนไหวอัตโนมัติ</h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  ตรวจสอบย้อนหลังได้ทุกบิล ระบุชื่อพนักงาน ยอดก่อน-หลัง และเลขที่เอกสารอ้างอิง
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 flex items-center">
            <div className="w-full bg-white border border-slate-200 rounded-xl p-8 space-y-6">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 text-xs font-medium text-slate-500">
                  <ShieldCheck className="w-4 h-4 text-blue-700" />
                  <span>ยืนยันตัวตนผ่านบัญชี Google / Gmail</span>
                </div>
                <h2 className="font-display text-2xl font-bold text-slate-900">
                  เข้าสู่ระบบคลังสินค้า
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  เข้าสู่ระบบด้วยบัญชี Gmail ของคุณเพื่อเริ่มจัดการสต็อกและบันทึกการเคลื่อนไหวสินค้า
                </p>
              </div>

              {authError && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg p-3.5 space-y-2.5 leading-relaxed">
                  <p className="font-medium">{authError}</p>
                  {unauthorizedDomain && (
                    <div className="text-xs text-slate-700 bg-white border border-red-200 rounded-md p-3 space-y-2">
                      <p className="font-semibold text-slate-900">วิธีแก้ไขใน Firebase Console:</p>
                      <ol className="list-decimal list-inside space-y-1">
                        <li>เปิดหน้า Authentication → Settings → Authorized domains</li>
                        <li>กด Add domain แล้ววางโดเมนนี้ลงไป:</li>
                      </ol>
                      <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded px-2.5 py-1.5">
                        <code className="text-[11px] font-mono text-slate-900 truncate flex-1">
                          {unauthorizedDomain}
                        </code>
                        <button
                          type="button"
                          onClick={handleCopyDomain}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 hover:text-blue-800 shrink-0"
                        >
                          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          {copied ? 'คัดลอกแล้ว' : 'คัดลอก'}
                        </button>
                      </div>
                      <a
                        href={`https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/authentication/settings`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline pt-0.5"
                      >
                        เปิดตั้งค่า Authentication ใน Firebase Console
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={signInWithGoogle}
                disabled={signingIn}
                className="w-full inline-flex items-center justify-center gap-3 px-5 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
              >
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#ffffff"
                    d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81Z"
                  />
                </svg>
                <span>{signingIn ? 'กำลังเชื่อมต่อ Google...' : 'เข้าสู่ระบบด้วย Gmail (Google)'}</span>
              </button>

              <div className="pt-4 border-t border-slate-100 text-xs text-slate-500 space-y-1">
                <p>ข้อมูลสินค้าและประวัติสต็อกทั้งหมดจัดเก็บอย่างปลอดภัยบน Cloud Firestore</p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white py-4 px-6 text-center text-xs text-slate-500">
        KlangFlow Warehouse Inventory System · Real-time Stock Sync
      </footer>
    </div>
  );
}
