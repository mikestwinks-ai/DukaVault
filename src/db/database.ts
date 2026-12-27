import Dexie, { type Table } from 'dexie';
import type { CreditAccount, Product, Sale } from '../types/store';

export interface MetaRow {
  key: 'settings' | 'syncQueue' | 'deletedProductIds' | 'productOrder';
  value: unknown;
}

export class DukaVaultDB extends Dexie {
  products!: Table<Product, string>;
  sales!: Table<Sale, string>;
  credits!: Table<CreditAccount, string>;
  meta!: Table<MetaRow, string>;

  constructor(name = 'dukavault') {
    super(name);
    this.version(1).stores({
      products: 'id',
      sales: 'id, createdAt',
      credits: 'id, updatedAt',
      meta: 'key',
    });
  }
}

export const db = new DukaVaultDB();
