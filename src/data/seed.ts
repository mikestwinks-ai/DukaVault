import type { DukaVaultState, Product, Sale, CreditAccount, ShopSettings } from '../types/store';
import { getFutureDateISO } from '../utils/format';

export const DEFAULT_SETTINGS: ShopSettings = {
  shopName: 'Kora Goods & Studio',
  ownerName: 'Sarah Namukasa',
  whatsappNumber: '256772410890',
  location: 'Kisementi, Kampala',
  tagline: 'Curated footwear, bags, skincare & everyday tech. Fast boda delivery in Kampala.',
  simulateOffline: false,
  lastSyncedAt: new Date().toISOString(),
};

export function createSeedData(): DukaVaultState {
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 60 * 60 * 1000).toISOString();
  const daysAgo = (d: number) => new Date(now - d * 24 * 60 * 60 * 1000).toISOString();

  const products: Product[] = [
    {
      id: 'prod_sneakers',
      sku: 'FTW-104',
      name: 'CloudCourt Sage Sneakers',
      category: 'Footwear',
      costPrice: 95000,
      sellingPrice: 145000,
      stock: 6,
      lowStockThreshold: 3,
      imageUrl: '/src/assets/images/product_sneakers_1798315845119.jpg',
      description: 'Low-top leather sneakers in crisp white & olive sage. Sizes 38–44.',
      updatedAt: hoursAgo(2),
    },
    {
      id: 'prod_bag',
      sku: 'BAG-209',
      name: 'Siena Pebbled Crossbody',
      category: 'Bags',
      costPrice: 68000,
      sellingPrice: 115000,
      stock: 2,
      lowStockThreshold: 3,
      imageUrl: '/src/assets/images/product_crossbody_bag_1798315847150.jpg',
      description: 'Structured cognac leather with brushed brass clasp & adjustable strap.',
      updatedAt: hoursAgo(4),
    },
    {
      id: 'prod_earbuds',
      sku: 'ELC-312',
      name: 'PulseBuds Mini ANC',
      category: 'Electronics',
      costPrice: 52000,
      sellingPrice: 88000,
      stock: 9,
      lowStockThreshold: 3,
      imageUrl: '/src/assets/images/product_earbuds_1798315846239.jpg',
      description: '24hr battery, matte obsidian case, crisp call mic & fast USB-C charge.',
      updatedAt: hoursAgo(1),
    },
    {
      id: 'prod_serum',
      sku: 'SKN-415',
      name: 'Lumen Vitamin C Serum',
      category: 'Skincare',
      costPrice: 28000,
      sellingPrice: 48000,
      stock: 1,
      lowStockThreshold: 4,
      imageUrl: '/src/assets/images/product_skincare_serum_1798315847017.jpg',
      description: '30ml brightening amber dropper serum for daily glow & even tone.',
      updatedAt: hoursAgo(3),
    },
    {
      id: 'prod_watch',
      sku: 'ELC-508',
      name: 'Nordic Titan Smartwatch',
      category: 'Electronics',
      costPrice: 135000,
      sellingPrice: 210000,
      stock: 4,
      lowStockThreshold: 2,
      imageUrl: '/src/assets/images/product_smartwatch_1798315849161.jpg',
      description: 'Brushed titanium bezel, heart-rate monitor, 7-day battery & slate strap.',
      updatedAt: hoursAgo(5),
    },
    {
      id: 'prod_shades',
      sku: 'ACC-621',
      name: 'Solana Tortoise Shades',
      category: 'Accessories',
      costPrice: 24000,
      sellingPrice: 45000,
      stock: 0,
      lowStockThreshold: 3,
      imageUrl: '/src/assets/images/product_sunglasses_1798315845926.jpg',
      description: 'Polarized UV400 acetate frames in warm amber tortoiseshell.',
      updatedAt: hoursAgo(8),
    },
  ];

  const credits: CreditAccount[] = [
    {
      id: 'cred_1',
      customerName: 'Grace Achieng',
      customerPhone: '0774198234',
      items: [
        {
          productId: 'prod_bag',
          name: 'Siena Pebbled Crossbody',
          quantity: 1,
          unitPrice: 115000,
          saleDate: daysAgo(9),
          receiptNo: 'DV-4082',
        },
      ],
      totalOwed: 115000,
      amountPaid: 40000,
      dueDate: getFutureDateISO(-3), // Overdue by 3 days
      payments: [
        {
          id: 'pay_101',
          amount: 40000,
          method: 'MTN MoMo',
          note: 'Deposit at pickup',
          paidAt: daysAgo(9),
        },
      ],
      createdAt: daysAgo(9),
      updatedAt: daysAgo(9),
      synced: true,
    },
    {
      id: 'cred_2',
      customerName: 'David Ssemwogerere',
      customerPhone: '0702654190',
      items: [
        {
          productId: 'prod_watch',
          name: 'Nordic Titan Smartwatch',
          quantity: 1,
          unitPrice: 210000,
          saleDate: daysAgo(2),
          receiptNo: 'DV-4119',
        },
      ],
      totalOwed: 210000,
      amountPaid: 100000,
      dueDate: getFutureDateISO(2), // Due in 2 days
      payments: [
        {
          id: 'pay_102',
          amount: 100000,
          method: 'Airtel Money',
          note: 'First installment',
          paidAt: daysAgo(2),
        },
      ],
      createdAt: daysAgo(2),
      updatedAt: daysAgo(2),
      synced: true,
    },
    {
      id: 'cred_3',
      customerName: 'Prossy Nalwoga',
      customerPhone: '0789340112',
      items: [
        {
          productId: 'prod_serum',
          name: 'Lumen Vitamin C Serum',
          quantity: 1,
          unitPrice: 48000,
          saleDate: hoursAgo(4),
          receiptNo: 'DV-4187',
        },
        {
          productId: 'prod_earbuds',
          name: 'PulseBuds Mini ANC',
          quantity: 1,
          unitPrice: 88000,
          saleDate: hoursAgo(4),
          receiptNo: 'DV-4187',
        },
      ],
      totalOwed: 136000,
      amountPaid: 0,
      dueDate: getFutureDateISO(5), // Due in 5 days
      payments: [],
      createdAt: hoursAgo(4),
      updatedAt: hoursAgo(4),
      synced: true,
    },
  ];

  const sales: Sale[] = [
    {
      id: 'sale_1',
      receiptNo: 'DV-4191',
      items: [
        {
          productId: 'prod_sneakers',
          name: 'CloudCourt Sage Sneakers',
          quantity: 1,
          unitPrice: 145000,
          unitCost: 95000,
        },
      ],
      totalAmount: 145000,
      totalCost: 95000,
      profit: 50000,
      paymentMethod: 'MTN MoMo',
      customerName: 'Brian Okello',
      createdAt: hoursAgo(1.2),
      synced: true,
    },
    {
      id: 'sale_2',
      receiptNo: 'DV-4189',
      items: [
        {
          productId: 'prod_earbuds',
          name: 'PulseBuds Mini ANC',
          quantity: 2,
          unitPrice: 88000,
          unitCost: 52000,
        },
      ],
      totalAmount: 176000,
      totalCost: 104000,
      profit: 72000,
      paymentMethod: 'Cash',
      createdAt: hoursAgo(2.6),
      synced: true,
    },
    {
      id: 'sale_3',
      receiptNo: 'DV-4187',
      items: [
        {
          productId: 'prod_serum',
          name: 'Lumen Vitamin C Serum',
          quantity: 1,
          unitPrice: 48000,
          unitCost: 28000,
        },
        {
          productId: 'prod_earbuds',
          name: 'PulseBuds Mini ANC',
          quantity: 1,
          unitPrice: 88000,
          unitCost: 52000,
        },
      ],
      totalAmount: 136000,
      totalCost: 80000,
      profit: 56000,
      paymentMethod: 'Credit',
      customerName: 'Prossy Nalwoga',
      customerPhone: '0789340112',
      creditId: 'cred_3',
      createdAt: hoursAgo(4),
      synced: true,
    },
    {
      id: 'sale_4',
      receiptNo: 'DV-4182',
      items: [
        {
          productId: 'prod_bag',
          name: 'Siena Pebbled Crossbody',
          quantity: 1,
          unitPrice: 115000,
          unitCost: 68000,
        },
      ],
      totalAmount: 115000,
      totalCost: 68000,
      profit: 47000,
      paymentMethod: 'Airtel Money',
      customerName: 'Miriam Katushabe',
      createdAt: hoursAgo(5.5),
      synced: true,
    },
  ];

  return {
    products,
    sales,
    credits,
    syncQueue: [],
    deletedProductIds: [],
    settings: {
      ...DEFAULT_SETTINGS,
      lastSyncedAt: new Date(now).toISOString(),
    },
  };
}
