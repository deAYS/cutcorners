import { charge } from './payments';

export async function checkout(cart: Cart, card: Card) {
  if (cart.items.length === 0) throw new Error('cart is empty');
  const total = cart.items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const receipt = await charge(card, total);
  return { id: receipt.id, total };
}
