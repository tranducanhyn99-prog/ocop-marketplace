import { sampleProducts } from '../../../../market/catalog';

export function GET() {
  return Response.json(sampleProducts);
}
