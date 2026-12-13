import { useCartStore } from '../store/cartStore';

export function useCart() {
  const store = useCartStore();
  const totalItems = store.items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = store.items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0
  );
  const shippingFee = subtotal === 0 || subtotal >= 500000 ? 0 : 30000;
  const total = subtotal + shippingFee;

  return {
    ...store,
    totalItems,
    subtotal,
    shippingFee,
    total,
  };
}
