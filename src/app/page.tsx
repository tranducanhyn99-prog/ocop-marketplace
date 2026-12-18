import Market from '../market/Market';
import { sampleProducts } from '../market/catalog';

export default function Home() {
  return <Market products={sampleProducts} />;
}
