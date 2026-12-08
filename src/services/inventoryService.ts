import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  BLUEPRINT_LIMITS,
  WORKSPACE_ID,
  type MovementType,
  type Product,
  type ProductFormInput,
  type StaffDirectoryEntry,
  type StaffProfile,
  type StockMovement,
  type UserRole,
  validateProductInput,
} from '../types/inventory';

function generateSafeId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${rand}`.slice(0, BLUEPRINT_LIMITS.id.max);
}

function sanitizeDisplayName(user: User): string {
  const raw = (user.displayName || user.email?.split('@')[0] || 'พนักงานคลังสินค้า').trim();
  return raw.slice(0, BLUEPRINT_LIMITS.displayName.max) || 'พนักงานคลังสินค้า';
}

function sanitizePhotoUrl(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > BLUEPRINT_LIMITS.photoURL.max) return undefined;
  return trimmed;
}

export async function ensureStaffProfile(user: User): Promise<StaffProfile> {
  const uid = user.uid;
  const email = (user.email || '').trim();
  const displayName = sanitizeDisplayName(user);
  const photoURL = sanitizePhotoUrl(user.photoURL);
  const isDefaultAdmin = email.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL.toLowerCase();

  const userRef = doc(db, 'users', uid);
  const dirRef = doc(db, 'staffDirectory', uid);

  let existingSnap;
  try {
    existingSnap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }

  if (existingSnap.exists()) {
    const existing = existingSnap.data() as StaffProfile;
    const expectedRole: UserRole =
      isDefaultAdmin && existing.role !== 'admin' ? 'admin' : existing.role;

    const needsSync =
      existing.displayName !== displayName ||
      (existing.photoURL || undefined) !== photoURL ||
      existing.role !== expectedRole;

    if (needsSync) {
      const batch = writeBatch(db);
      const userUpdate: Record<string, unknown> = {
        displayName,
        role: expectedRole,
        updatedAt: serverTimestamp(),
      };
      const dirUpdate: Record<string, unknown> = {
        displayName,
        role: expectedRole,
        updatedAt: serverTimestamp(),
      };
      if (photoURL) {
        userUpdate.photoURL = photoURL;
        dirUpdate.photoURL = photoURL;
      }
      batch.update(userRef, userUpdate);
      batch.update(dirRef, dirUpdate);
      try {
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
      }
    }

    return {
      ...existing,
      displayName,
      photoURL: photoURL || existing.photoURL,
      role: expectedRole,
    };
  }

  const initialRole: UserRole = isDefaultAdmin ? 'admin' : 'staff';
  const batch = writeBatch(db);

  const profilePayload: Record<string, unknown> = {
    uid,
    email,
    displayName,
    role: initialRole,
    workspaceId: WORKSPACE_ID,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  const directoryPayload: Record<string, unknown> = {
    uid,
    displayName,
    role: initialRole,
    workspaceId: WORKSPACE_ID,
    updatedAt: serverTimestamp(),
  };

  if (photoURL) {
    profilePayload.photoURL = photoURL;
    directoryPayload.photoURL = photoURL;
  }

  batch.set(userRef, profilePayload);
  batch.set(dirRef, directoryPayload);

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${uid}`);
  }

  return {
    uid,
    email,
    displayName,
    photoURL,
    role: initialRole,
    workspaceId: WORKSPACE_ID,
  };
}

export function subscribeProducts(
  onData: (products: Product[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const path = 'products';
  const q = query(
    collection(db, path),
    where('workspaceId', '==', WORKSPACE_ID),
    limit(200)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => d.data() as Product);
      items.sort((a, b) => {
        const ta = a.updatedAt?.toMillis?.() ?? 0;
        const tb = b.updatedAt?.toMillis?.() ?? 0;
        return tb - ta;
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeMovements(
  onData: (movements: StockMovement[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const path = 'movements';
  const q = query(
    collection(db, path),
    where('workspaceId', '==', WORKSPACE_ID),
    limit(200)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => d.data() as StockMovement);
      items.sort((a, b) => {
        const ta = a.createdAt?.toMillis?.() ?? 0;
        const tb = b.createdAt?.toMillis?.() ?? 0;
        return tb - ta;
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeStaffDirectory(
  onData: (staff: StaffDirectoryEntry[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const path = 'staffDirectory';
  const q = query(
    collection(db, path),
    where('workspaceId', '==', WORKSPACE_ID),
    limit(50)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => d.data() as StaffDirectoryEntry);
      items.sort((a, b) => (a.role === 'admin' ? -1 : b.role === 'admin' ? 1 : a.displayName.localeCompare(b.displayName)));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function createProductWithInitialStock(
  input: ProductFormInput,
  staff: StaffProfile
): Promise<string> {
  const validationError = validateProductInput(input, { checkInitialQty: true });
  if (validationError) {
    throw new Error(validationError);
  }

  const productId = generateSafeId('prd');
  const productRef = doc(db, 'products', productId);
  const sku = input.sku.trim();
  const barcode = input.barcode.trim();
  const name = input.name.trim();
  const category = input.category.trim();
  const unit = input.unit.trim();
  const location = input.location.trim();
  const notes = (input.notes || '').trim();
  const quantity = Number(input.quantity);
  const minStock = Number(input.minStock);
  const unitPrice = Number(input.unitPrice);

  const batch = writeBatch(db);

  const productPayload: Record<string, unknown> = {
    id: productId,
    workspaceId: WORKSPACE_ID,
    sku,
    barcode,
    name,
    category,
    unit,
    location,
    quantity,
    minStock,
    unitPrice,
    createdByUid: staff.uid,
    updatedByUid: staff.uid,
    updatedByName: staff.displayName.slice(0, BLUEPRINT_LIMITS.displayName.max),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (notes) {
    productPayload.notes = notes;
  }

  batch.set(productRef, productPayload);

  if (quantity > 0) {
    const movementId = generateSafeId('mov');
    const movementRef = doc(db, 'movements', movementId);
    batch.set(movementRef, {
      id: movementId,
      workspaceId: WORKSPACE_ID,
      productId,
      productName: name,
      sku,
      barcode,
      unit,
      type: 'IN',
      delta: quantity,
      beforeQty: 0,
      afterQty: quantity,
      reference: 'INITIAL-STOCK',
      note: 'เพิ่มสินค้าใหม่เข้าคลัง',
      staffUid: staff.uid,
      staffName: staff.displayName.slice(0, BLUEPRINT_LIMITS.displayName.max),
      createdAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `products/${productId}`);
  }

  return productId;
}

export async function updateProductDetails(
  productId: string,
  input: ProductFormInput,
  staff: StaffProfile
): Promise<void> {
  const validationError = validateProductInput(input, { checkInitialQty: false });
  if (validationError) {
    throw new Error(validationError);
  }

  const productRef = doc(db, 'products', productId);
  const notes = (input.notes || '').trim();

  const updatePayload: Record<string, unknown> = {
    sku: input.sku.trim(),
    barcode: input.barcode.trim(),
    name: input.name.trim(),
    category: input.category.trim(),
    unit: input.unit.trim(),
    location: input.location.trim(),
    minStock: Number(input.minStock),
    unitPrice: Number(input.unitPrice),
    notes,
    updatedByUid: staff.uid,
    updatedByName: staff.displayName.slice(0, BLUEPRINT_LIMITS.displayName.max),
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(productRef, updatePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `products/${productId}`);
  }
}

export async function recordStockMovement(params: {
  productId: string;
  type: MovementType;
  amount: number; // For IN/OUT: positive magnitude. For ADJUST: target new quantity.
  reference?: string;
  note?: string;
  staff: StaffProfile;
}): Promise<{ beforeQty: number; afterQty: number }> {
  const { productId, type, amount, staff } = params;
  const reference = (params.reference || '').trim().slice(0, BLUEPRINT_LIMITS.reference.max);
  const note = (params.note || '').trim().slice(0, BLUEPRINT_LIMITS.movementNote.max);

  if (!Number.isFinite(amount) || amount < 0 || amount > BLUEPRINT_LIMITS.quantityMax) {
    throw new Error('กรุณาระบุจำนวนที่ถูกต้อง');
  }
  if ((type === 'IN' || type === 'OUT') && amount <= 0) {
    throw new Error('จำนวนรับเข้าหรือเบิกจ่ายต้องมากกว่า 0');
  }

  const productRef = doc(db, 'products', productId);
  const movementId = generateSafeId('mov');
  const movementRef = doc(db, 'movements', movementId);

  try {
    const result = await runTransaction(db, async (tx) => {
      const prodSnap = await tx.get(productRef);
      if (!prodSnap.exists()) {
        throw new Error('ไม่พบรายการสินค้านี้ในระบบ');
      }

      const prod = prodSnap.data() as Product;
      const beforeQty = Number(prod.quantity);
      let afterQty = beforeQty;
      let delta = 0;

      if (type === 'IN') {
        delta = Number(amount);
        afterQty = beforeQty + delta;
      } else if (type === 'OUT') {
        delta = -Number(amount);
        afterQty = beforeQty + delta;
        if (afterQty < 0) {
          throw new Error(`สต็อกคงเหลือไม่เพียงพอ (คงเหลือ ${beforeQty} ${prod.unit})`);
        }
      } else {
        afterQty = Number(amount);
        delta = afterQty - beforeQty;
        if (delta === 0) {
          throw new Error('จำนวนคงเหลือใหม่เท่ากับจำนวนเดิม ไม่มีการเปลี่ยนแปลง');
        }
      }

      if (afterQty > BLUEPRINT_LIMITS.quantityMax) {
        throw new Error('จำนวนสต็อกรวมเกินขีดจำกัดสูงสุดของระบบ');
      }

      tx.update(productRef, {
        quantity: afterQty,
        updatedByUid: staff.uid,
        updatedByName: staff.displayName.slice(0, BLUEPRINT_LIMITS.displayName.max),
        updatedAt: serverTimestamp(),
      });

      const movementPayload: Record<string, unknown> = {
        id: movementId,
        workspaceId: WORKSPACE_ID,
        productId: prod.id,
        productName: prod.name,
        sku: prod.sku,
        barcode: prod.barcode,
        unit: prod.unit,
        type,
        delta,
        beforeQty,
        afterQty,
        staffUid: staff.uid,
        staffName: staff.displayName.slice(0, BLUEPRINT_LIMITS.displayName.max),
        createdAt: serverTimestamp(),
      };

      if (reference) movementPayload.reference = reference;
      if (note) movementPayload.note = note;

      tx.set(movementRef, movementPayload);

      return { beforeQty, afterQty };
    });

    return result;
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('สต็อกคงเหลือไม่เพียงพอ') ||
        error.message.includes('ไม่พบรายการสินค้า') ||
        error.message.includes('จำนวนคงเหลือใหม่เท่ากับ') ||
        error.message.includes('เกินขีดจำกัด'))
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `products/${productId}`);
  }
}

export async function deleteProduct(productId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
  }
}

export async function updateStaffRole(targetUid: string, role: UserRole): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', targetUid), {
    role,
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'staffDirectory', targetUid), {
    role,
    updatedAt: serverTimestamp(),
  });
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${targetUid}`);
  }
}

export async function seedSampleWarehouseData(staff: StaffProfile): Promise<number> {
  const samples: ProductFormInput[] = [
    {
      sku: 'ELC-1001',
      barcode: '8851234001011',
      name: 'เครื่องสแกนบาร์โค้ดไร้สาย 2D Pro',
      category: 'อุปกรณ์คลังสินค้า',
      unit: 'เครื่อง',
      location: 'Zone A-01',
      quantity: 24,
      minStock: 8,
      unitPrice: 2450,
      notes: 'รองรับทั้ง 1D Barcode และ QR Code',
    },
    {
      sku: 'PKG-2040',
      barcode: '8851234002049',
      name: 'กล่องลูกฟูก 5 ชั้น ขนาด M (40x30x25 ซม.)',
      category: 'บรรจุภัณฑ์',
      unit: 'ใบ',
      location: 'Zone B-04',
      quantity: 180,
      minStock: 200,
      unitPrice: 28,
      notes: 'สั่งผลิตล็อตถัดไปเมื่อต่ำกว่า 200 ใบ',
    },
    {
      sku: 'LBL-3012',
      barcode: '8851234003015',
      name: 'สติ๊กเกอร์ความร้อน Thermal Label 100x150mm',
      category: 'วัสดุสิ้นเปลือง',
      unit: 'ม้วน',
      location: 'Zone B-02',
      quantity: 65,
      minStock: 20,
      unitPrice: 145,
      notes: 'ม้วนละ 500 ดวง สำหรับเครื่องพิมพ์ใบปะหน้า',
    },
    {
      sku: 'SAF-4008',
      barcode: '8851234004005',
      name: 'ถุงมือผ้าเคลือบยางกันลื่น (แพ็ค 12 คู่)',
      category: 'อุปกรณ์เซฟตี้',
      unit: 'แพ็ค',
      location: 'Zone C-01',
      quantity: 0,
      minStock: 10,
      unitPrice: 320,
      notes: 'รอรับเข้าล็อตใหม่จากซัพพลายเออร์',
    },
    {
      sku: 'ELC-1088',
      barcode: '8851234001080',
      name: 'พาวเวอร์แบงค์อุตสาหกรรม 20,000 mAh',
      category: 'อิเล็กทรอนิกส์',
      unit: 'ชิ้น',
      location: 'Zone A-03',
      quantity: 42,
      minStock: 15,
      unitPrice: 890,
      notes: 'เก็บในชั้นควบคุมอุณหภูมิ',
    },
    {
      sku: 'LOG-5010',
      barcode: '8851234005019',
      name: 'พาเลทพลาสติก Heavy Duty 100x120 ซม.',
      category: 'อุปกรณ์คลังสินค้า',
      unit: 'ตัว',
      location: 'Zone D-01',
      quantity: 12,
      minStock: 15,
      unitPrice: 1650,
      notes: 'รับน้ำหนักสถิตได้ 4,000 กก.',
    },
  ];

  const batch = writeBatch(db);
  for (const item of samples) {
    const productId = generateSafeId('prd');
    const productRef = doc(db, 'products', productId);
    batch.set(productRef, {
      id: productId,
      workspaceId: WORKSPACE_ID,
      sku: item.sku,
      barcode: item.barcode,
      name: item.name,
      category: item.category,
      unit: item.unit,
      location: item.location,
      quantity: item.quantity,
      minStock: item.minStock,
      unitPrice: item.unitPrice,
      notes: item.notes,
      createdByUid: staff.uid,
      updatedByUid: staff.uid,
      updatedByName: staff.displayName.slice(0, BLUEPRINT_LIMITS.displayName.max),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (item.quantity > 0) {
      const movementId = generateSafeId('mov');
      const movementRef = doc(db, 'movements', movementId);
      batch.set(movementRef, {
        id: movementId,
        workspaceId: WORKSPACE_ID,
        productId,
        productName: item.name,
        sku: item.sku,
        barcode: item.barcode,
        unit: item.unit,
        type: 'IN',
        delta: item.quantity,
        beforeQty: 0,
        afterQty: item.quantity,
        reference: 'DEMO-SEED',
        note: 'นำเข้าข้อมูลตัวอย่างเริ่มต้น',
        staffUid: staff.uid,
        staffName: staff.displayName.slice(0, BLUEPRINT_LIMITS.displayName.max),
        createdAt: serverTimestamp(),
      });
    }
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'products');
  }

  return samples.length;
}
