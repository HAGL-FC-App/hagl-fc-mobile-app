import { useQuery } from '@tanstack/react-query';
import { productService } from '../services/productService';

export function useProducts() {
  return useQuery({
    queryKey: ['products'],
    queryFn: productService.getProducts,
  });
}

export function useProductDetail(productId: string) {
  return useQuery({
    queryKey: ['products', productId],
    queryFn: () => productService.getProductById(productId),
    enabled: Boolean(productId),
  });
}
