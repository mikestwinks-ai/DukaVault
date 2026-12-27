import {
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(), // Firebase Auth UID
  email: text('email').notNull(),
  displayName: text('display_name'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const shopSettings = pgTable('shop_settings', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  shopName: text('shop_name').notNull(),
  ownerName: text('owner_name').notNull(),
  whatsappNumber: text('whatsapp_number').notNull(),
  location: text('location').notNull(),
  tagline: text('tagline').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const products = pgTable(
  'products',
  {
    rowId: serial('row_id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    clientId: text('client_id').notNull(),
    sku: text('sku').notNull(),
    name: text('name').notNull(),
    category: text('category').notNull(),
    costPrice: integer('cost_price').notNull(),
    sellingPrice: integer('selling_price').notNull(),
    stock: integer('stock').notNull(),
    lowStockThreshold: integer('low_stock_threshold').notNull(),
    imageUrl: text('image_url'),
    description: text('description'),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [uniqueIndex('products_user_client_idx').on(table.userId, table.clientId)]
);

export const sales = pgTable(
  'sales',
  {
    rowId: serial('row_id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    clientId: text('client_id').notNull(),
    receiptNo: text('receipt_no').notNull(),
    itemsJson: jsonb('items_json').notNull(),
    totalAmount: integer('total_amount').notNull(),
    totalCost: integer('total_cost').notNull(),
    profit: integer('profit').notNull(),
    paymentMethod: text('payment_method').notNull(),
    customerName: text('customer_name'),
    customerPhone: text('customer_phone'),
    creditId: text('credit_id'),
    createdAt: text('created_at').notNull(),
  },
  (table) => [uniqueIndex('sales_user_client_idx').on(table.userId, table.clientId)]
);

export const credits = pgTable(
  'credits',
  {
    rowId: serial('row_id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    clientId: text('client_id').notNull(),
    customerName: text('customer_name').notNull(),
    customerPhone: text('customer_phone').notNull(),
    itemsJson: jsonb('items_json').notNull(),
    totalOwed: integer('total_owed').notNull(),
    amountPaid: integer('amount_paid').notNull(),
    dueDate: text('due_date').notNull(),
    paymentsJson: jsonb('payments_json').notNull(),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [uniqueIndex('credits_user_client_idx').on(table.userId, table.clientId)]
);
