import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { DukaVaultState, Product } from '../types/store';
import { app } from './firebase';

const firestore = getFirestore(app);
const MAX_BATCH_SIZE = 400;

export interface PublicShopCatalog {
  shopName: string;
  location: string;
  tagline: string;
  whatsappNumber: string;
  categories: string[];
  products: Array<Pick<
    Product,
    'id' | 'sku' | 'name' | 'category' | 'sellingPrice' | 'stock' | 'lowStockThreshold' | 'imageUrl' | 'description'
  >>;
}

export async function fetchOwnedPublicShopSettings(ownerUid: string): Promise<{
  slug: string;
  categories: string[];
} | null> {
  const shops = await getDocs(
    query(collection(firestore, 'publicShops'), where('ownerUid', '==', ownerUid), limit(1))
  );
  const shop = shops.docs[0];
  if (!shop) return null;
  const categories = shop.data().categories;
  return {
    slug: shop.id,
    categories: Array.isArray(categories)
      ? categories.filter((category): category is string => typeof category === 'string')
      : [],
  };
}

export async function fetchPublicShop(merchantId: string): Promise<PublicShopCatalog | null> {
  const shopRef = doc(firestore, 'publicShops', merchantId);
  const [shopSnapshot, productSnapshots] = await Promise.all([
    getDoc(shopRef),
    getDocs(collection(shopRef, 'products')),
  ]);
  if (!shopSnapshot.exists()) return null;

  const shop = shopSnapshot.data();
  return {
    shopName: typeof shop.shopName === 'string' ? shop.shopName : 'Shop',
    location: typeof shop.location === 'string' ? shop.location : '',
    tagline: typeof shop.tagline === 'string' ? shop.tagline : '',
    whatsappNumber: typeof shop.whatsappNumber === 'string' ? shop.whatsappNumber : '',
    categories: Array.isArray(shop.categories)
      ? shop.categories.filter((category): category is string => typeof category === 'string')
      : [],
    products: productSnapshots.docs.map((snapshot) => {
      const product = snapshot.data();
      return {
        id: snapshot.id,
        sku: typeof product.sku === 'string' ? product.sku : '',
        name: typeof product.name === 'string' ? product.name : 'Product',
        category: typeof product.category === 'string' ? product.category : 'Other',
        sellingPrice: Number(product.sellingPrice) || 0,
        stock: Number(product.stock) || 0,
        lowStockThreshold: Number(product.lowStockThreshold) || 0,
        imageUrl: typeof product.imageUrl === 'string' ? product.imageUrl : undefined,
        description: typeof product.description === 'string' ? product.description : undefined,
      };
    }),
  };
}

export async function publishPublicShop(state: DukaVaultState, ownerUid: string): Promise<void> {
  const merchantId = state.settings.publicShopSlug.trim();
  if (!merchantId) throw new Error('Set a public shop slug before publishing your catalog.');

  const shopRef = doc(firestore, 'publicShops', merchantId);
  await setDoc(shopRef, {
    ownerUid,
    shopName: state.settings.shopName,
    location: state.settings.location,
    tagline: state.settings.tagline,
    whatsappNumber: state.settings.whatsappNumber,
    categories: state.settings.categories,
    updatedAt: serverTimestamp(),
  });

  const productsRef = collection(shopRef, 'products');
  const currentProducts = await getDocs(productsRef);
  const activeIds = new Set(state.products.map((product) => product.id));
  const obsolete = currentProducts.docs.filter((snapshot) => !activeIds.has(snapshot.id));
  for (let offset = 0; offset < state.products.length; offset += MAX_BATCH_SIZE) {
    const batch = writeBatch(firestore);
    state.products.slice(offset, offset + MAX_BATCH_SIZE).forEach((product) =>
      batch.set(doc(productsRef, product.id), publicProduct(product))
    );
    await batch.commit();
  }
  for (let offset = 0; offset < obsolete.length; offset += MAX_BATCH_SIZE) {
    const batch = writeBatch(firestore);
    obsolete.slice(offset, offset + MAX_BATCH_SIZE).forEach((snapshot) =>
      batch.delete(snapshot.ref)
    );
    await batch.commit();
  }

  if (typeof localStorage !== 'undefined') {
    const key = `dukavault:published-shop:${ownerUid}`;
    const previousSlug = localStorage.getItem(key);
    if (previousSlug && previousSlug !== merchantId) {
      const previousRef = doc(firestore, 'publicShops', previousSlug);
      const previousProducts = await getDocs(collection(previousRef, 'products'));
      for (let offset = 0; offset < previousProducts.size; offset += MAX_BATCH_SIZE) {
        const batch = writeBatch(firestore);
        previousProducts.docs.slice(offset, offset + MAX_BATCH_SIZE).forEach((snapshot) =>
          batch.delete(snapshot.ref)
        );
        await batch.commit();
      }
      await deleteDoc(previousRef);
    }
    localStorage.setItem(key, merchantId);
  }
}

function publicProduct(product: Product) {
  return {
    sku: product.sku,
    name: product.name,
    category: product.category,
    sellingPrice: product.sellingPrice,
    stock: product.stock,
    lowStockThreshold: product.lowStockThreshold,
    imageUrl: product.imageUrl ?? null,
    description: product.description ?? null,
  };
}
