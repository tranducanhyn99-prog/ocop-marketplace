import { z } from 'zod';

export const productList = z.array(
  z.object({
    id: z.string().regex(/^[a-z0-9-]+$/),
    name: z.string().min(1),
    unit: z.string().min(1),
    price: z.number().int().nonnegative(),
    fresh: z.boolean(),
    ocop: z.number().int().min(3).max(5).optional(),
    rating: z.string(),
  }),
);
export type Product = z.infer<typeof productList>[number];

export const sampleProducts: Product[] = [
  { id: 'dau', name: 'Dâu tây Đà Lạt', unit: 'Hộp 500 g', price: 110000, fresh: true, rating: '4,8' },
  {
    id: 'coffee',
    name: 'Cà phê Arabica Cầu Đất',
    unit: 'Gói 250 g',
    price: 150000,
    fresh: false,
    rating: '4,9',
    ocop: 4,
  },
  {
    id: 'mat',
    name: 'Mật ong hoa cà phê',
    unit: 'Chai 500 ml',
    price: 150000,
    fresh: false,
    rating: '4,9',
    ocop: 4,
  },
  { id: 'avocado', name: 'Bơ sáp Lâm Đồng', unit: 'Túi 1 kg', price: 85000, fresh: true, rating: '4,7' },
  { id: 'orange', name: 'Cam sành', unit: 'Túi 1 kg', price: 60000, fresh: true, rating: '4,8' },
  { id: 'grapes', name: 'Nho đen', unit: 'Hộp 500 g', price: 90000, fresh: true, rating: '4,8' },
  { id: 'apple', name: 'Táo đỏ', unit: 'Túi 1 kg', price: 98000, fresh: true, rating: '4,6' },
  { id: 'watermelon', name: 'Dưa hấu', unit: 'Quả 2 kg', price: 56000, fresh: true, rating: '4,8' },
];

export type Cart = Record<string, number>;
export const money = (amount: number) => amount.toLocaleString('vi-VN') + ' ₫';

export function deliveries(products: Product[], cart: Cart, local: boolean) {
  return [true, false].flatMap((fresh) => {
    const items = products.filter((p) => p.fresh === fresh && cart[p.id] > 0);
    if (!items.length) return [];
    const fee = fresh ? 10000 : 20000;
    const total = items.reduce((sum, p) => sum + p.price * cart[p.id], fee);
    return [{ fresh, items, fee, total, allowed: !fresh || local }];
  });
}
