'use server';

import { database } from '../../../server/account';
import { recordProductView } from '../../../server/product-views';

export async function countView(product:string, id:string) {
  await recordProductView(database(), product, id);
}
