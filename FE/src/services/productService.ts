import { Product } from '../types/models';
import { API_CONFIG, apiRequest } from './apiClient';
import { MOCK_PRODUCTS } from './mockDatabase';

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const productService = {
  async getProducts(): Promise<Product[]> {
    if (!API_CONFIG.useMock) {
      return apiRequest<Product[]>('/products');
    }
    await delay(350);
    return MOCK_PRODUCTS;
  },

  async getProductById(id: string): Promise<Product | undefined> {
    if (!API_CONFIG.useMock) {
      return apiRequest<Product>(`/products/${id}`);
    }
    await delay(200);
    return MOCK_PRODUCTS.find((p) => p.id === id);
  },
};
