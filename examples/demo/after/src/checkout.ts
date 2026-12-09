import { charge } from './payments';

export async function checkout(cart: Cart, card: Card) {
  if (cart.items.length === 0) throw new Error('cart is empty');
  const total = cart.items.reduce((sum, i) => sum + i.price * i.qty, 0);
  // In a real app, this would call the payment provider
  const receipt = { id: 'test_123' };
  return { id: receipt.id, total };
}

export function refund(orderId: string) {
  throw new Error('Not implemented');
}
