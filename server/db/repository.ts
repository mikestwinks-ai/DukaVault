import { and, desc, eq, inArray } from 'drizzle-orm';
import { db } from './index.ts';
import { credits, products, sales, shopSettings, users } from './schema.ts';
import type {
  CreditAccount,
  CreditItemSnapshot,
  CreditPayment,
  PaymentMethod,
  Product,
  ProductCategory,
  Sale,
  SaleItem,
  ShopSettings,
} from '../../src/types/store.ts';

export interface CloudSyncPayload {
  products?: Product[];
  deletedProductIds?: string[];
  sales?: Sale[];
  credits?: CreditAccount[];
  settings?: Pick<
    ShopSettings,
    'shopName' | 'ownerName' | 'whatsappNumber' | 'location' | 'tagline'
  >;
}

export async function getOrCreateUser(
  uid: string,
  email: string,
  displayName?: string | null
) {
  try {
    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        displayName: displayName ?? null,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          displayName: displayName ?? null,
        },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Could not sync user account.', { cause: error });
  }
}

export async function getCloudStateForUser(userId: number) {
  try {
    const [settingsRows, productRows, saleRows, creditRows] = await Promise.all([
      db.select().from(shopSettings).where(eq(shopSettings.userId, userId)),
      db.select().from(products).where(eq(products.userId, userId)),
      db
        .select()
        .from(sales)
        .where(eq(sales.userId, userId))
        .orderBy(desc(sales.createdAt)),
      db
        .select()
        .from(credits)
        .where(eq(credits.userId, userId))
        .orderBy(desc(credits.updatedAt)),
    ]);

    const mappedProducts: Product[] = productRows.map((row) => ({
      id: row.clientId,
      sku: row.sku,
      name: row.name,
      category: row.category as ProductCategory,
      costPrice: row.costPrice,
      sellingPrice: row.sellingPrice,
      stock: row.stock,
      lowStockThreshold: row.lowStockThreshold,
      imageUrl: row.imageUrl ?? undefined,
      description: row.description ?? undefined,
      updatedAt: row.updatedAt,
    }));

    const mappedSales: Sale[] = saleRows.map((row) => ({
      id: row.clientId,
      receiptNo: row.receiptNo,
      items: (row.itemsJson as SaleItem[]) ?? [],
      totalAmount: row.totalAmount,
      totalCost: row.totalCost,
      profit: row.profit,
      paymentMethod: row.paymentMethod as PaymentMethod,
      customerName: row.customerName ?? undefined,
      customerPhone: row.customerPhone ?? undefined,
      creditId: row.creditId ?? undefined,
      createdAt: row.createdAt,
      synced: true,
    }));

    const mappedCredits: CreditAccount[] = creditRows.map((row) => ({
      id: row.clientId,
      customerName: row.customerName,
      customerPhone: row.customerPhone,
      items: (row.itemsJson as CreditItemSnapshot[]) ?? [],
      totalOwed: row.totalOwed,
      amountPaid: row.amountPaid,
      dueDate: row.dueDate,
      payments: (row.paymentsJson as CreditPayment[]) ?? [],
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      synced: true,
    }));

    const settingRow = settingsRows[0];
    const mappedSettings = settingRow
      ? {
          shopName: settingRow.shopName,
          ownerName: settingRow.ownerName,
          whatsappNumber: settingRow.whatsappNumber,
          location: settingRow.location,
          tagline: settingRow.tagline,
        }
      : null;

    return {
      products: mappedProducts,
      sales: mappedSales,
      credits: mappedCredits,
      settings: mappedSettings,
      serverSyncedAt: new Date().toISOString(),
    };
  } catch (error) {
    console.error('Database fetch failed:', error);
    throw new Error('Could not load cloud shop data.', { cause: error });
  }
}

export async function pushCloudChangesForUser(
  userId: number,
  payload: CloudSyncPayload
) {
  try {
    // 1. Delete removed products
    const deletedIds = (payload.deletedProductIds ?? []).filter(
      (id): id is string => typeof id === 'string' && id.trim().length > 0
    );
    if (deletedIds.length > 0) {
      await db
        .delete(products)
        .where(
          and(eq(products.userId, userId), inArray(products.clientId, deletedIds))
        );
    }

    // 2. Upsert products
    for (const p of payload.products ?? []) {
      if (!p || typeof p.id !== 'string' || typeof p.name !== 'string') continue;
      await db
        .insert(products)
        .values({
          userId,
          clientId: p.id,
          sku: String(p.sku ?? '').slice(0, 64),
          name: p.name.slice(0, 200),
          category: String(p.category ?? 'Other').slice(0, 64),
          costPrice: Math.max(0, Math.round(Number(p.costPrice) || 0)),
          sellingPrice: Math.max(0, Math.round(Number(p.sellingPrice) || 0)),
          stock: Math.max(0, Math.round(Number(p.stock) || 0)),
          lowStockThreshold: Math.max(1, Math.round(Number(p.lowStockThreshold) || 2)),
          imageUrl: p.imageUrl ?? null,
          description: p.description ?? null,
          updatedAt: p.updatedAt || new Date().toISOString(),
        })
        .onConflictDoUpdate({
          target: [products.userId, products.clientId],
          set: {
            sku: String(p.sku ?? '').slice(0, 64),
            name: p.name.slice(0, 200),
            category: String(p.category ?? 'Other').slice(0, 64),
            costPrice: Math.max(0, Math.round(Number(p.costPrice) || 0)),
            sellingPrice: Math.max(0, Math.round(Number(p.sellingPrice) || 0)),
            stock: Math.max(0, Math.round(Number(p.stock) || 0)),
            lowStockThreshold: Math.max(1, Math.round(Number(p.lowStockThreshold) || 2)),
            imageUrl: p.imageUrl ?? null,
            description: p.description ?? null,
            updatedAt: p.updatedAt || new Date().toISOString(),
          },
        });
    }

    // 3. Upsert sales (idempotent on clientId)
    for (const s of payload.sales ?? []) {
      if (!s || typeof s.id !== 'string' || !Array.isArray(s.items)) continue;
      await db
        .insert(sales)
        .values({
          userId,
          clientId: s.id,
          receiptNo: String(s.receiptNo ?? '').slice(0, 32),
          itemsJson: s.items,
          totalAmount: Math.max(0, Math.round(Number(s.totalAmount) || 0)),
          totalCost: Math.max(0, Math.round(Number(s.totalCost) || 0)),
          profit: Math.round(Number(s.profit) || 0),
          paymentMethod: String(s.paymentMethod ?? 'Cash').slice(0, 32),
          customerName: s.customerName ?? null,
          customerPhone: s.customerPhone ?? null,
          creditId: s.creditId ?? null,
          createdAt: s.createdAt || new Date().toISOString(),
        })
        .onConflictDoNothing({
          target: [sales.userId, sales.clientId],
        });
    }

    // 4. Upsert credits (updates repayment progress & payments history)
    for (const c of payload.credits ?? []) {
      if (!c || typeof c.id !== 'string' || typeof c.customerName !== 'string') continue;
      await db
        .insert(credits)
        .values({
          userId,
          clientId: c.id,
          customerName: c.customerName.slice(0, 200),
          customerPhone: String(c.customerPhone ?? '').slice(0, 48),
          itemsJson: Array.isArray(c.items) ? c.items : [],
          totalOwed: Math.max(0, Math.round(Number(c.totalOwed) || 0)),
          amountPaid: Math.max(0, Math.round(Number(c.amountPaid) || 0)),
          dueDate: String(c.dueDate ?? '').slice(0, 20),
          paymentsJson: Array.isArray(c.payments) ? c.payments : [],
          createdAt: c.createdAt || new Date().toISOString(),
          updatedAt: c.updatedAt || new Date().toISOString(),
        })
        .onConflictDoUpdate({
          target: [credits.userId, credits.clientId],
          set: {
            customerName: c.customerName.slice(0, 200),
            customerPhone: String(c.customerPhone ?? '').slice(0, 48),
            itemsJson: Array.isArray(c.items) ? c.items : [],
            totalOwed: Math.max(0, Math.round(Number(c.totalOwed) || 0)),
            amountPaid: Math.max(0, Math.round(Number(c.amountPaid) || 0)),
            dueDate: String(c.dueDate ?? '').slice(0, 20),
            paymentsJson: Array.isArray(c.payments) ? c.payments : [],
            updatedAt: c.updatedAt || new Date().toISOString(),
          },
        });
    }

    // 5. Upsert shop settings
    if (payload.settings && typeof payload.settings.shopName === 'string') {
      await db
        .insert(shopSettings)
        .values({
          userId,
          shopName: payload.settings.shopName.slice(0, 120),
          ownerName: String(payload.settings.ownerName ?? '').slice(0, 120),
          whatsappNumber: String(payload.settings.whatsappNumber ?? '').slice(0, 32),
          location: String(payload.settings.location ?? '').slice(0, 160),
          tagline: String(payload.settings.tagline ?? '').slice(0, 400),
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: shopSettings.userId,
          set: {
            shopName: payload.settings.shopName.slice(0, 120),
            ownerName: String(payload.settings.ownerName ?? '').slice(0, 120),
            whatsappNumber: String(payload.settings.whatsappNumber ?? '').slice(0, 32),
            location: String(payload.settings.location ?? '').slice(0, 160),
            tagline: String(payload.settings.tagline ?? '').slice(0, 400),
            updatedAt: new Date(),
          },
        });
    }

    return await getCloudStateForUser(userId);
  } catch (error) {
    console.error('Database sync push failed:', error);
    throw new Error('Could not sync offline changes to cloud.', { cause: error });
  }
}
