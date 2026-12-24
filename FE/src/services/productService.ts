import { Product, ProductCategory, ProductVariant } from '../types/models';
import { API_CONFIG, apiRequest } from './apiClient';
import { MOCK_PRODUCTS } from './mockDatabase';

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface ApiProductVariant {
  id: string;
  sku?: string;
  size?: string | null;
  color?: string | null;
  price?: number | string;
  stock?: number;
  status?: string;
}

interface ApiProductImage {
  id?: string;
  imageUrl?: string;
  url?: string;
  sortOrder?: number;
}

interface ApiProduct {
  id: string;
  name: string;
  slug?: string;
  sku?: string;
  description?: string | null;
  basePrice?: number | string;
  price?: number | string;
  originalPrice?: number | string | null;
  thumbnail?: string | null;
  images?: Array<string | ApiProductImage>;
  category?: string | { name?: string; slug?: string };
  variants?: ApiProductVariant[];
  stock?: number;
  badge?: Product['badge'];
  isFeatured?: boolean;
  status?: string;
}

function normalizeCategory(raw: ApiProduct['category']): ProductCategory {
  const key = (typeof raw === 'string' ? raw : raw?.slug ?? raw?.name ?? '').toUpperCase();
  if (key.includes('TRAIN') || key.includes('POLO') || key.includes('TAP')) return 'TRAINING';
  if (key.includes('ACCESS') || key.includes('PHU_KIEN') || key.includes('PHU-KIEN')) {
    return 'ACCESSORY';
  }
  return 'JERSEY';
}

function normalizeProduct(raw: ApiProduct): Product {
  const variants: ProductVariant[] = (raw.variants ?? [])
    .filter((v) => !v.status || v.status === 'ACTIVE')
    .map((v) => ({
      id: v.id,
      price: Number(v.price ?? raw.price ?? raw.basePrice ?? 0),
      size: v.size ?? v.color ?? 'Tiêu chuẩn',
      color: v.color ?? undefined,
      stock: Number(v.stock ?? 0),
    }));

  const imageList = (raw.images ?? [])
    .slice()
    .sort((a, b) => {
      const aOrder = typeof a === 'object' ? (a.sortOrder ?? 0) : 0;
      const bOrder = typeof b === 'object' ? (b.sortOrder ?? 0) : 0;
      return aOrder - bOrder;
    })
    .map((img) => (typeof img === 'string' ? img : (img.imageUrl ?? img.url ?? '')))
    .filter(Boolean);

  if (raw.thumbnail && !imageList.includes(raw.thumbnail)) {
    imageList.unshift(raw.thumbnail);
  }

  const computedStock =
    raw.stock != null
      ? Number(raw.stock)
      : variants.reduce((sum, v) => sum + v.stock, 0);

  const price = Number(raw.price ?? raw.basePrice ?? 0);
  const originalPrice = raw.originalPrice != null ? Number(raw.originalPrice) : undefined;

  return {
    id: raw.id,
    name: raw.name,
    sku: raw.sku ?? raw.variants?.[0]?.sku ?? raw.slug ?? raw.id,
    description: raw.description ?? '',
    price,
    originalPrice,
    images: imageList,
    category: normalizeCategory(raw.category),
    variants,
    stock: computedStock,
    badge: raw.badge ?? (raw.isFeatured ? 'HOT' : 'CHINH_HANG'),
    status:
      raw.status === 'OUT_OF_STOCK' || raw.status === 'DISCONTINUED' || computedStock <= 0
        ? 'OUT_OF_STOCK'
        : 'AVAILABLE',
  };
}

export const productService = {
  async getProducts(): Promise<Product[]> {
    if (!API_CONFIG.useMock) {
      const products = await apiRequest<ApiProduct[]>('/products');
      return (products ?? []).map(normalizeProduct);
    }
    await delay(350);
    return MOCK_PRODUCTS;
  },

  async getProductById(id: string): Promise<Product | undefined> {
    if (!API_CONFIG.useMock) {
      const product = await apiRequest<ApiProduct>(`/products/${id}`);
      return product ? normalizeProduct(product) : undefined;
    }
    await delay(200);
    return MOCK_PRODUCTS.find((p) => p.id === id);
  },
};
