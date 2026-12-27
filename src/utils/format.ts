import type { CreditAccount, Product, Sale, ShopSettings } from '../types/store';

export function formatUGX(amount: number): string {
  const rounded = Math.round(Number.isFinite(amount) ? amount : 0);
  const abs = Math.abs(rounded).toLocaleString('en-US');
  return rounded < 0 ? `-UGX ${abs}` : `UGX ${abs}`;
}

export function formatCompactUGX(amount: number): string {
  const rounded = Math.round(Number.isFinite(amount) ? amount : 0);
  if (Math.abs(rounded) >= 1_000_000) {
    const val = (rounded / 1_000_000).toFixed(rounded % 1_000_000 === 0 ? 0 : 1);
    return `UGX ${val}M`;
  }
  return formatUGX(rounded);
}

export function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function nextReceiptNo(sales: Array<{ receiptNo: string }>): string {
  const highest = sales.reduce(
    (max, s) => Math.max(max, Number(s.receiptNo.replace(/\D/g, '')) || 0),
    1000
  );
  return `DV-${highest + 1}`;
}

export function isSameDay(isoA: string, isoB: string = new Date().toISOString()): boolean {
  const a = new Date(isoA);
  const b = new Date(isoB);
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function formatShortDate(dateStr: string): string {
  const date = new Date(dateStr.length === 10 ? `${dateStr}T12:00:00` : dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('en-UG', {
    day: 'numeric',
    month: 'short',
  });
}

export function formatTime(isoStr: string): string {
  const date = new Date(isoStr);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('en-UG', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function getCreditBalance(credit: CreditAccount): number {
  return Math.max(0, credit.totalOwed - credit.amountPaid);
}

export function getDaysUntilDue(dueDate: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(`${dueDate}T00:00:00`);
  if (Number.isNaN(due.getTime())) return 0;
  return Math.round((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function isCreditOverdue(credit: CreditAccount): boolean {
  if (getCreditBalance(credit) <= 0) return false;
  return getDaysUntilDue(credit.dueDate) < 0;
}

export function normalizePhoneForWA(phone: string): string {
  let digits = phone.replace(/\D/g, '').replace(/^00/, '');
  if (!digits) return '';
  // +256 0772... : drop the trunk zero after the country code
  digits = digits.replace(/^(25[456])0(?=\d{9}$)/, '$1');
  if (/^0\d{9}$/.test(digits)) return `256${digits.slice(1)}`;
  if (/^7\d{8}$/.test(digits)) return `256${digits}`;
  return digits;
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const normalized = normalizePhoneForWA(phone);
  const encoded = encodeURIComponent(message);
  if (!normalized) {
    return `https://wa.me/?text=${encoded}`;
  }
  return `https://wa.me/${normalized}?text=${encoded}`;
}

export function getAvailabilityLabel(
  product: Pick<Product, 'stock' | 'lowStockThreshold'>
): string {
  if (product.stock <= 0) return 'Sold Out';
  if (product.stock <= product.lowStockThreshold) {
    return product.stock === 1 ? 'Only 1 Left' : `Only ${product.stock} Left`;
  }
  return 'In Stock';
}

export function createShareCardText(product: Product, settings: ShopSettings): string {
  const waPhone = normalizePhoneForWA(settings.whatsappNumber);
  const status = getAvailabilityLabel(product);
  const lines = [
    `${product.name}`,
    `Price: ${formatUGX(product.sellingPrice)}`,
    `Status: ${status} (${product.category})`,
    product.description ? product.description : '',
    '',
    `Order from ${settings.shopName}:`,
    waPhone ? `https://wa.me/${waPhone}?text=${encodeURIComponent(`Hi ${settings.shopName}, I'd like to order ${product.name} (${formatUGX(product.sellingPrice)}).`)}` : `${settings.shopName} · ${settings.location}`,
  ];
  return lines.filter((line, idx) => line !== '' || idx === lines.length - 3).join('\n');
}

export function createReceiptText(sale: Sale, settings: ShopSettings): string {
  const itemLines = sale.items
    .map(
      (item) =>
        `• ${item.name} x${item.quantity} — ${formatUGX(item.unitPrice * item.quantity)}`
    )
    .join('\n');
  return [
    `${settings.shopName} — Receipt`,
    `Receipt: ${sale.receiptNo}`,
    `Date: ${formatShortDate(sale.createdAt)} · ${formatTime(sale.createdAt)}`,
    `--------------------------------`,
    itemLines,
    `--------------------------------`,
    `Total: ${formatUGX(sale.totalAmount)}`,
    `Payment: ${sale.paymentMethod}`,
    sale.customerName ? `Customer: ${sale.customerName}` : '',
    '',
    `Thank you for shopping with ${settings.shopName}!`,
  ]
    .filter(Boolean)
    .join('\n');
}

export function createCreditReminderText(
  credit: CreditAccount,
  settings: ShopSettings
): string {
  const balance = getCreditBalance(credit);
  const dueText = isCreditOverdue(credit)
    ? `which was due on ${formatShortDate(credit.dueDate)}`
    : `due on ${formatShortDate(credit.dueDate)}`;
  return [
    `Hello ${credit.customerName},`,
    ``,
    `Friendly reminder from ${settings.shopName} about your pending balance of ${formatUGX(balance)}, ${dueText}.`,
    ``,
    `You can settle via MTN MoMo, Airtel Money, or Cash at the shop. Please let us know if you've already sent payment. Thank you!`,
  ].join('\n');
}

export function createCatalogOrderText(
  product: Pick<Product, 'name' | 'sellingPrice'>,
  settings: ShopSettings
): string {
  return `Hi ${settings.shopName}, I would like to order: ${product.name} (${formatUGX(product.sellingPrice)}). Is it available for pickup or delivery?`;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function getFutureDateISO(daysFromNow: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}
