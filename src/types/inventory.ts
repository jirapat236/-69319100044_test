import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'admin' | 'staff';
export type MovementType = 'IN' | 'OUT' | 'ADJUST';
export type StockHealth = 'normal' | 'low' | 'out';

export const WORKSPACE_ID = 'main' as const;
export const ADMIN_BOOTSTRAP_EMAIL = 'jirapat.sarapant@intrachai.ac.th';

// Synchronized verbatim with firebase-blueprint.json and firestore.rules
export const BLUEPRINT_LIMITS = {
  id: { min: 1, max: 128, pattern: /^[a-zA-Z0-9_\-]+$/ },
  sku: { min: 1, max: 64, pattern: /^[a-zA-Z0-9\-_.\/]+$/ },
  barcode: { min: 1, max: 128, pattern: /^[a-zA-Z0-9\-_.\/]+$/ },
  name: { min: 1, max: 160 },
  category: { min: 1, max: 64 },
  unit: { min: 1, max: 32 },
  location: { min: 1, max: 64 },
  notes: { max: 500 },
  reference: { max: 100 },
  movementNote: { max: 300 },
  displayName: { min: 1, max: 100 },
  photoURL: { max: 500 },
  quantityMax: 10_000_000,
  priceMax: 100_000_000,
} as const;

export interface StaffProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: UserRole;
  workspaceId: typeof WORKSPACE_ID;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface StaffDirectoryEntry {
  uid: string;
  displayName: string;
  photoURL?: string;
  role: UserRole;
  workspaceId: typeof WORKSPACE_ID;
  updatedAt?: Timestamp;
}

export interface Product {
  id: string;
  workspaceId: typeof WORKSPACE_ID;
  sku: string;
  barcode: string;
  name: string;
  category: string;
  unit: string;
  location: string;
  quantity: number;
  minStock: number;
  unitPrice: number;
  notes?: string;
  createdByUid: string;
  updatedByUid: string;
  updatedByName: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface StockMovement {
  id: string;
  workspaceId: typeof WORKSPACE_ID;
  productId: string;
  productName: string;
  sku: string;
  barcode: string;
  unit: string;
  type: MovementType;
  delta: number;
  beforeQty: number;
  afterQty: number;
  reference?: string;
  note?: string;
  staffUid: string;
  staffName: string;
  createdAt?: Timestamp;
}

export interface ProductFormInput {
  sku: string;
  barcode: string;
  name: string;
  category: string;
  unit: string;
  location: string;
  quantity: number;
  minStock: number;
  unitPrice: number;
  notes?: string;
}

export function getStockHealth(product: Pick<Product, 'quantity' | 'minStock'>): StockHealth {
  if (product.quantity <= 0) return 'out';
  if (product.quantity <= product.minStock) return 'low';
  return 'normal';
}

export function validateProductInput(
  input: ProductFormInput,
  options: { checkInitialQty?: boolean } = {}
): string | null {
  const sku = input.sku.trim();
  const barcode = input.barcode.trim();
  const name = input.name.trim();
  const category = input.category.trim();
  const unit = input.unit.trim();
  const location = input.location.trim();
  const notes = (input.notes || '').trim();

  if (!sku || sku.length > BLUEPRINT_LIMITS.sku.max || !BLUEPRINT_LIMITS.sku.pattern.test(sku)) {
    return 'รหัส SKU ต้องมีความยาว 1–64 ตัวอักษร และใช้ได้เฉพาะ A-Z, 0-9, -, _, ., /';
  }
  if (!barcode || barcode.length > BLUEPRINT_LIMITS.barcode.max || !BLUEPRINT_LIMITS.barcode.pattern.test(barcode)) {
    return 'รหัส Barcode/QR ต้องมีความยาว 1–128 ตัวอักษร และใช้ได้เฉพาะ A-Z, 0-9, -, _, ., /';
  }
  if (!name || name.length > BLUEPRINT_LIMITS.name.max) {
    return `ชื่อสินค้าต้องไม่ว่างและไม่เกิน ${BLUEPRINT_LIMITS.name.max} ตัวอักษร`;
  }
  if (!category || category.length > BLUEPRINT_LIMITS.category.max) {
    return `หมวดหมู่ต้องไม่ว่างและไม่เกิน ${BLUEPRINT_LIMITS.category.max} ตัวอักษร`;
  }
  if (!unit || unit.length > BLUEPRINT_LIMITS.unit.max) {
    return `หน่วยนับต้องไม่ว่างและไม่เกิน ${BLUEPRINT_LIMITS.unit.max} ตัวอักษร`;
  }
  if (!location || location.length > BLUEPRINT_LIMITS.location.max) {
    return `ตำแหน่งจัดเก็บต้องไม่ว่างและไม่เกิน ${BLUEPRINT_LIMITS.location.max} ตัวอักษร`;
  }
  if (options.checkInitialQty) {
    if (!Number.isFinite(input.quantity) || input.quantity < 0 || input.quantity > BLUEPRINT_LIMITS.quantityMax) {
      return 'จำนวนตั้งต้นต้องอยู่ระหว่าง 0 ถึง 10,000,000';
    }
  }
  if (!Number.isFinite(input.minStock) || input.minStock < 0 || input.minStock > BLUEPRINT_LIMITS.quantityMax) {
    return 'จุดแจ้งเตือนสต็อกต่ำต้องอยู่ระหว่าง 0 ถึง 10,000,000';
  }
  if (!Number.isFinite(input.unitPrice) || input.unitPrice < 0 || input.unitPrice > BLUEPRINT_LIMITS.priceMax) {
    return 'ราคาต่อหน่วยต้องอยู่ระหว่าง 0 ถึง 100,000,000';
  }
  if (notes.length > BLUEPRINT_LIMITS.notes.max) {
    return `หมายเหตุต้องไม่เกิน ${BLUEPRINT_LIMITS.notes.max} ตัวอักษร`;
  }
  return null;
}
