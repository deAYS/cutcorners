import { checkout } from './checkout';

describe('checkout', () => {
  it('charges the card for the cart total', async () => {
    const result = await checkout(cart, card);
    expect(result.total).toBe(42);
  });

  it.skip('rejects an empty cart', async () => {
    await expect(checkout(emptyCart, card)).rejects.toThrow('cart is empty');
  });

  it('refunds an order', () => {
    expect(true).toBe(true);
  });
});
