import { useCallback, useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Camera,
  Keyboard,
  PackagePlus,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { getStockHealth, type MovementType, type Product } from '../types/inventory';

interface BarcodeScannerModalProps {
  open: boolean;
  products: Product[];
  onClose: () => void;
  onSelectMovement: (product: Product, type: MovementType) => void;
  onCreateWithBarcode: (barcode: string) => void;
}

type ScanMode = 'camera' | 'upload' | 'manual';

const SUPPORTED_FORMATS = [
  Html5QrcodeSupportedFormats.QR_CODE,
  Html5QrcodeSupportedFormats.EAN_13,
  Html5QrcodeSupportedFormats.EAN_8,
  Html5QrcodeSupportedFormats.CODE_128,
  Html5QrcodeSupportedFormats.CODE_39,
  Html5QrcodeSupportedFormats.UPC_A,
  Html5QrcodeSupportedFormats.UPC_E,
];

export function BarcodeScannerModal({
  open,
  products,
  onClose,
  onSelectMovement,
  onCreateWithBarcode,
}: BarcodeScannerModalProps) {
  const readerId = useId().replace(/:/g, '_');
  const containerId = `qr-reader-${readerId}`;
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const runningRef = useRef(false);

  const [mode, setMode] = useState<ScanMode>('manual');
  const [manualInput, setManualInput] = useState('');
  const [scannedCode, setScannedCode] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);

  const stopCamera = useCallback(async () => {
    const instance = scannerRef.current;
    if (!instance) return;
    try {
      if (runningRef.current) {
        await instance.stop();
        runningRef.current = false;
      }
      instance.clear();
    } catch {
      // Ignore cleanup errors when modal unmounts
    } finally {
      scannerRef.current = null;
      setCameraActive(false);
    }
  }, []);

  const handleDetectedCode = useCallback(
    (rawCode: string) => {
      const cleaned = rawCode.trim();
      if (!cleaned) return;
      setScannedCode(cleaned);
      setManualInput(cleaned);
      void stopCamera();
    },
    [stopCamera]
  );

  useEffect(() => {
    if (!open) {
      void stopCamera();
      setScannedCode(null);
      setCameraError(null);
      return;
    }
  }, [open, stopCamera]);

  useEffect(() => {
    if (!open || mode !== 'camera' || scannedCode) {
      void stopCamera();
      return;
    }

    let cancelled = false;
    setCameraError(null);

    const timer = window.setTimeout(async () => {
      if (cancelled) return;
      const el = document.getElementById(containerId);
      if (!el) return;

      try {
        const html5Qr = new Html5Qrcode(containerId, {
          formatsToSupport: SUPPORTED_FORMATS,
          verbose: false,
        });
        scannerRef.current = html5Qr;
        await html5Qr.start(
          { facingMode: 'environment' },
          {
            fps: 10,
            qrbox: { width: 250, height: 150 },
          },
          (decodedText) => {
            if (!cancelled) {
              handleDetectedCode(decodedText);
            }
          },
          () => {
            // Ignore frame-by-frame decode misses
          }
        );
        if (!cancelled) {
          runningRef.current = true;
          setCameraActive(true);
        } else {
          await html5Qr.stop().catch(() => undefined);
          html5Qr.clear();
        }
      } catch (err) {
        if (!cancelled) {
          setCameraActive(false);
          const msg = err instanceof Error ? err.message : String(err);
          if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('notallowed')) {
            setCameraError('เบราว์เซอร์ไม่ได้รับอนุญาตให้เข้าถึงกล้อง กรุณาอนุญาตการใช้กล้องหรือสลับไปใช้โหมดอัปโหลดรูป / พิมพ์รหัส');
          } else {
            setCameraError('ไม่พบกล้องหรือกล้องกำลังถูกใช้งานอยู่ สามารถอัปโหลดรูปภาพหรือยิงบาร์โค้ดผ่าน USB ได้ทันที');
          }
        }
      }
    }, 80);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      void stopCamera();
    };
  }, [open, mode, scannedCode, containerId, handleDetectedCode, stopCamera]);

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCameraError(null);

    const tempId = `${containerId}-file`;
    let tempEl = document.getElementById(tempId);
    if (!tempEl) {
      tempEl = document.createElement('div');
      tempEl.id = tempId;
      tempEl.style.display = 'none';
      document.body.appendChild(tempEl);
    }

    try {
      const fileScanner = new Html5Qrcode(tempId, {
        formatsToSupport: SUPPORTED_FORMATS,
        verbose: false,
      });
      const result = await fileScanner.scanFile(file, false);
      fileScanner.clear();
      handleDetectedCode(result);
    } catch {
      setCameraError('ไม่สามารถอ่าน Barcode หรือ QR Code จากรูปภาพนี้ได้ กรุณาลองภาพที่คมชัดขึ้น');
    } finally {
      e.target.value = '';
    }
  };

  const handleManualSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (manualInput.trim()) {
      handleDetectedCode(manualInput.trim());
    }
  };

  if (!open) return null;

  const matchedProduct = scannedCode
    ? products.find(
        (p) =>
          p.barcode.toLowerCase() === scannedCode.toLowerCase() ||
          p.sku.toLowerCase() === scannedCode.toLowerCase()
      )
    : undefined;

  const matchedHealth = matchedProduct ? getStockHealth(matchedProduct) : null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">สแกน Barcode / QR Code</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Segmented Mode Selector */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setScannedCode(null);
                setMode('manual');
              }}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'manual'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Keyboard className="w-4 h-4 shrink-0" />
              เครื่องยิง USB / พิมพ์
            </button>
            <button
              type="button"
              onClick={() => {
                setScannedCode(null);
                setMode('camera');
              }}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'camera'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Camera className="w-4 h-4 shrink-0" />
              กล้องถ่ายรูป
            </button>
            <button
              type="button"
              onClick={() => {
                setScannedCode(null);
                setMode('upload');
              }}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                mode === 'upload'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Upload className="w-4 h-4 shrink-0" />
              อัปโหลดรูป
            </button>
          </div>

          {!scannedCode && mode === 'manual' && (
            <form onSubmit={handleManualSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="barcode-manual-input"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  ยิงบาร์โค้ดด้วยเครื่องสแกน หรือพิมพ์รหัส Barcode / SKU
                </label>
                <div className="flex gap-2">
                  <input
                    id="barcode-manual-input"
                    type="text"
                    autoFocus
                    value={manualInput}
                    onChange={(e) => setManualInput(e.target.value)}
                    placeholder="เช่น 8851234001011 หรือ ELC-1001"
                    className="flex-1 px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    <Search className="w-4 h-4" />
                    ค้นหา
                  </button>
                </div>
              </div>

              {products.length > 0 && (
                <div className="pt-2 border-t border-slate-100">
                  <p className="text-xs text-slate-500 mb-2">รหัสสินค้าที่มีในคลัง (คลิกเพื่อจำลองการสแกน):</p>
                  <div className="flex flex-wrap gap-2">
                    {products.slice(0, 4).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handleDetectedCode(p.barcode)}
                        className="px-2.5 py-1.5 text-xs font-mono text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap"
                      >
                        {p.barcode} · {p.sku}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </form>
          )}

          {!scannedCode && mode === 'camera' && (
            <div className="space-y-3">
              <div
                id={containerId}
                className="w-full min-h-[260px] bg-slate-900 rounded-lg overflow-hidden flex items-center justify-center text-xs text-slate-300"
              />
              {cameraActive && (
                <p className="text-xs text-slate-600 text-center">
                  นำ Barcode หรือ QR Code ให้อยู่ภายในกรอบกล้องเพื่อสแกนอัตโนมัติ
                </p>
              )}
              {cameraError && (
                <div className="bg-amber-50 border border-amber-200 text-amber-800 text-xs rounded-lg p-3">
                  {cameraError}
                </div>
              )}
            </div>
          )}

          {!scannedCode && mode === 'upload' && (
            <div className="space-y-3">
              <label className="flex flex-col items-center justify-center border border-dashed border-slate-300 rounded-lg p-8 cursor-pointer hover:bg-slate-50 transition-colors">
                <Upload className="w-7 h-7 text-slate-500 mb-2" />
                <span className="text-sm font-medium text-slate-900">
                  เลือกรูปภาพที่มี Barcode หรือ QR Code
                </span>
                <span className="text-xs text-slate-500 mt-1">
                  รองรับไฟล์ PNG, JPG, WEBP
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
              {cameraError && (
                <div className="bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg p-3">
                  {cameraError}
                </div>
              )}
            </div>
          )}

          {/* Scan Result Display */}
          {scannedCode && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-lg px-4 py-3">
                <div>
                  <p className="text-xs text-slate-500">รหัสที่สแกนได้</p>
                  <p className="font-mono text-sm font-semibold text-slate-900">{scannedCode}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setScannedCode(null);
                    setManualInput('');
                  }}
                  className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
                >
                  สแกนรหัสอื่น
                </button>
              </div>

              {matchedProduct ? (
                <div className="border border-slate-200 rounded-lg p-5 space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs text-slate-500 font-mono">
                        {matchedProduct.sku} · {matchedProduct.category} · {matchedProduct.location}
                      </p>
                      <h3 className="text-base font-semibold text-slate-900 mt-1">
                        {matchedProduct.name}
                      </h3>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs text-slate-500">คงเหลือล่าสุด</p>
                      <p className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                        {matchedProduct.quantity.toLocaleString('th-TH')}{' '}
                        <span className="text-sm font-sans font-normal text-slate-600">
                          {matchedProduct.unit}
                        </span>
                      </p>
                      <p
                        className={`text-xs font-medium mt-0.5 ${
                          matchedHealth === 'out'
                            ? 'text-red-600'
                            : matchedHealth === 'low'
                              ? 'text-amber-600'
                              : 'text-emerald-600'
                        }`}
                      >
                        {matchedHealth === 'out'
                          ? 'สถานะ: หมดสต็อก'
                          : matchedHealth === 'low'
                            ? 'สถานะ: ใกล้หมด'
                            : 'สถานะ: ปกติ'}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => onSelectMovement(matchedProduct, 'IN')}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <ArrowDownToLine className="w-4 h-4" />
                      บันทึกรับเข้า (+)
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectMovement(matchedProduct, 'OUT')}
                      disabled={matchedProduct.quantity <= 0}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-900 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <ArrowUpFromLine className="w-4 h-4" />
                      บันทึกเบิกจ่าย (-)
                    </button>
                  </div>
                </div>
              ) : (
                <div className="border border-slate-200 rounded-lg p-5 space-y-3">
                  <p className="text-sm font-medium text-slate-900">
                    ไม่พบสินค้าที่มีรหัสนี้ในคลังสินค้า
                  </p>
                  <p className="text-xs text-slate-600">
                    คุณสามารถเพิ่มสินค้าใหม่เข้าคลังโดยใช้รหัส Barcode/QR นี้ได้ทันที
                  </p>
                  <button
                    type="button"
                    onClick={() => onCreateWithBarcode(scannedCode)}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <PackagePlus className="w-4 h-4" />
                    เพิ่มสินค้าใหม่ด้วยรหัสนี้
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
