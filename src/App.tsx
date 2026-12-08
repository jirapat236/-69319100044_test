import { useEffect, useState } from 'react';
import {
  ArrowRightLeft,
  Boxes,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  ScanBarcode,
  Users,
  X,
} from 'lucide-react';
import { BarcodeScannerModal } from './components/BarcodeScannerModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginView } from './components/LoginView';
import { MovementModal } from './components/MovementModal';
import { ProductFormModal } from './components/ProductFormModal';
import { QrLabelModal } from './components/QrLabelModal';
import { AuthProvider, useAuth } from './context/AuthContext';
import {
  createProductWithInitialStock,
  deleteProduct,
  recordStockMovement,
  seedSampleWarehouseData,
  subscribeMovements,
  subscribeProducts,
  subscribeStaffDirectory,
  updateProductDetails,
  updateStaffRole,
} from './services/inventoryService';
import type {
  MovementType,
  Product,
  ProductFormInput,
  StaffDirectoryEntry,
  StockMovement,
  UserRole,
} from './types/inventory';
import { DashboardView } from './views/DashboardView';
import { MovementsView } from './views/MovementsView';
import { ProductsView } from './views/ProductsView';
import { StockTerminalView } from './views/StockTerminalView';
import { TeamView } from './views/TeamView';

type NavTab = 'dashboard' | 'products' | 'terminal' | 'movements' | 'team';

const TAB_TITLES: Record<NavTab, string> = {
  dashboard: 'ภาพรวมคลังสินค้า',
  products: 'รายการสินค้าคงเหลือ',
  terminal: 'รับเข้า / เบิกจ่ายสินค้า',
  movements: 'ประวัติความเคลื่อนไหว',
  team: 'ผู้ใช้งานและสิทธิ์',
};

function WarehouseWorkspace() {
  const { user, profile, authReady, signOut } = useAuth();

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [staffList, setStaffList] = useState<StaffDirectoryEntry[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Modals
  const [scannerOpen, setScannerOpen] = useState(false);
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [prefillBarcode, setPrefillBarcode] = useState<string | undefined>(undefined);

  const [movementModalState, setMovementModalState] = useState<{
    open: boolean;
    product: Product | null;
    type: MovementType;
  }>({ open: false, product: null, type: 'IN' });

  const [qrLabelProduct, setQrLabelProduct] = useState<Product | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  useEffect(() => {
    if (!authReady || !user || !profile) {
      setProducts([]);
      setMovements([]);
      setStaffList([]);
      setDataLoading(false);
      return;
    }

    setDataLoading(true);
    setSyncError(null);

    const handleSubError = (err: Error) => {
      setSyncError(err.message);
      setDataLoading(false);
    };

    const unsubProducts = subscribeProducts((items) => {
      setProducts(items);
      setDataLoading(false);
    }, handleSubError);

    const unsubMovements = subscribeMovements((items) => {
      setMovements(items);
    }, handleSubError);

    const unsubStaff = subscribeStaffDirectory((items) => {
      setStaffList(items);
    }, handleSubError);

    return () => {
      unsubProducts();
      unsubMovements();
      unsubStaff();
    };
  }, [authReady, user, profile]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-sm text-slate-600">กำลังตรวจสอบสถานะการเข้าสู่ระบบ...</div>
      </div>
    );
  }

  if (!user || !profile) {
    return <LoginView />;
  }

  const isAdmin = profile.role === 'admin';

  const handleOpenAddProduct = (barcode?: string) => {
    setEditingProduct(null);
    setPrefillBarcode(barcode);
    setProductModalOpen(true);
  };

  const handleOpenEditProduct = (product: Product) => {
    setEditingProduct(product);
    setPrefillBarcode(undefined);
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (input: ProductFormInput, editingId?: string) => {
    if (editingId) {
      await updateProductDetails(editingId, input, profile);
      showToast(`อัปเดตข้อมูลสินค้า "${input.name}" แล้ว`);
    } else {
      await createProductWithInitialStock(input, profile);
      showToast(`เพิ่มสินค้า "${input.name}" เข้าคลังแล้ว`);
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    await deleteProduct(product.id);
    showToast(`ลบสินค้า "${product.name}" แล้ว`);
  };

  const handleOpenQuickMovement = (product: Product, type: MovementType) => {
    setScannerOpen(false);
    setMovementModalState({ open: true, product, type });
  };

  const handleSubmitMovement = async (params: {
    productId: string;
    type: MovementType;
    amount: number;
    reference?: string;
    note?: string;
  }) => {
    const res = await recordStockMovement({
      ...params,
      staff: profile,
    });
    showToast(
      `อัปเดตสต็อกสำเร็จ (${res.beforeQty.toLocaleString('th-TH')} → ${res.afterQty.toLocaleString('th-TH')})`
    );
    return res;
  };

  const handleSeedSamples = async () => {
    const count = await seedSampleWarehouseData(profile);
    showToast(`นำเข้าสินค้าตัวอย่าง ${count} รายการเรียบร้อยแล้ว`);
  };

  const handleChangeRole = async (uid: string, role: UserRole) => {
    await updateStaffRole(uid, role);
    showToast('อัปเดตสิทธิ์พนักงานเรียบร้อยแล้ว');
  };

  const navItems: { id: NavTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'dashboard', label: 'ภาพรวมคลังสินค้า', icon: LayoutDashboard },
    { id: 'products', label: 'รายการสินค้า', icon: Boxes },
    { id: 'terminal', label: 'รับเข้า / เบิกจ่าย', icon: ArrowRightLeft },
    { id: 'movements', label: 'ประวัติเคลื่อนไหว', icon: History },
    { id: 'team', label: 'ผู้ใช้งานและสิทธิ์', icon: Users },
  ];

  const userInitial = profile.displayName.charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar (256px) */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200">
        <div className="h-16 px-6 flex items-center border-b border-slate-200">
          <span className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            KlangFlow
          </span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <div className="flex items-center gap-3 min-w-0">
            {profile.photoURL ? (
              <img
                src={profile.photoURL}
                alt={profile.displayName}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <div className="w-9 h-9 rounded-full bg-slate-200 text-slate-700 font-semibold text-sm flex items-center justify-center shrink-0">
                {userInitial}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-900 truncate">{profile.displayName}</p>
              <p className="text-xs text-slate-500 truncate">{profile.email}</p>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-xs font-medium text-slate-500">
              {isAdmin ? 'ผู้ดูแลระบบ' : 'พนักงานคลัง'}
            </span>
            <button
              type="button"
              onClick={signOut}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-red-600 transition-colors whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              ออกจากระบบ
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-white h-full flex flex-col border-r border-slate-200 z-10">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
              <span className="font-display text-lg font-bold text-slate-900">KlangFlow</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg"
                aria-label="ปิดเมนู"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-blue-50 text-blue-700'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200 space-y-2">
              <p className="text-sm font-medium text-slate-900 truncate">{profile.displayName}</p>
              <p className="text-xs text-slate-500 truncate">{profile.email}</p>
              <button
                type="button"
                onClick={signOut}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600 pt-1"
              >
                <LogOut className="w-3.5 h-3.5" />
                ออกจากระบบ
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100"
              aria-label="เปิดเมนู"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-400 whitespace-nowrap">คลังหลัก</span>
              <span className="hidden sm:inline text-slate-300">/</span>
              <h1 className="font-semibold text-slate-900 truncate">{TAB_TITLES[activeTab]}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setScannerOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <ScanBarcode className="w-4 h-4 text-blue-700 shrink-0" />
              <span className="hidden sm:inline">สแกน Barcode / QR</span>
              <span className="sm:hidden">สแกน</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenAddProduct()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>เพิ่มสินค้า</span>
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-4">
          {syncError && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-xl p-4 flex items-center justify-between gap-4">
              <span className="break-words">{syncError}</span>
              <button
                type="button"
                onClick={() => setSyncError(null)}
                className="text-xs font-medium underline shrink-0"
              >
                ปิด
              </button>
            </div>
          )}

          {toastMessage && (
            <div className="bg-slate-900 text-white text-sm rounded-xl px-4 py-3 flex items-center justify-between gap-4">
              <span>{toastMessage}</span>
              <button
                type="button"
                onClick={() => setToastMessage(null)}
                className="text-xs text-slate-300 hover:text-white shrink-0"
              >
                ปิด
              </button>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <DashboardView
              products={products}
              movements={movements}
              loading={dataLoading}
              onOpenScanner={() => setScannerOpen(true)}
              onOpenAddProduct={() => handleOpenAddProduct()}
              onQuickMovement={handleOpenQuickMovement}
              onSeedSampleData={handleSeedSamples}
              onNavigateTab={(tab) => setActiveTab(tab)}
            />
          )}

          {activeTab === 'products' && (
            <ProductsView
              products={products}
              isAdmin={isAdmin}
              onAddProduct={() => handleOpenAddProduct()}
              onEditProduct={handleOpenEditProduct}
              onDeleteProduct={handleDeleteProduct}
              onQuickMovement={handleOpenQuickMovement}
              onShowQrLabel={(prod) => setQrLabelProduct(prod)}
            />
          )}

          {activeTab === 'terminal' && (
            <StockTerminalView
              products={products}
              onOpenCameraScanner={() => setScannerOpen(true)}
              onSubmitMovement={handleSubmitMovement}
            />
          )}

          {activeTab === 'movements' && <MovementsView movements={movements} />}

          {activeTab === 'team' && (
            <TeamView
              currentProfile={profile}
              staffList={staffList}
              onChangeRole={handleChangeRole}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      <BarcodeScannerModal
        open={scannerOpen}
        products={products}
        onClose={() => setScannerOpen(false)}
        onSelectMovement={handleOpenQuickMovement}
        onCreateWithBarcode={(code) => {
          setScannerOpen(false);
          handleOpenAddProduct(code);
        }}
      />

      <ProductFormModal
        open={productModalOpen}
        editingProduct={editingProduct}
        initialBarcode={prefillBarcode}
        existingProducts={products}
        onClose={() => {
          setProductModalOpen(false);
          setEditingProduct(null);
          setPrefillBarcode(undefined);
        }}
        onSubmit={handleSaveProduct}
      />

      <MovementModal
        open={movementModalState.open}
        product={movementModalState.product}
        initialType={movementModalState.type}
        onClose={() => setMovementModalState((s) => ({ ...s, open: false }))}
        onSubmit={async (params) => {
          await handleSubmitMovement(params);
        }}
      />

      <QrLabelModal product={qrLabelProduct} onClose={() => setQrLabelProduct(null)} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <WarehouseWorkspace />
      </AuthProvider>
    </ErrorBoundary>
  );
}
