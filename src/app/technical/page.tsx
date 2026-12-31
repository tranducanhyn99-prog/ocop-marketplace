import { checkReadiness } from '../../server/readiness';

export const dynamic = 'force-dynamic';

export default async function TechnicalPage() {
  const result = await checkReadiness();
  return <main className="account technical"><h1>Kiểm tra kỹ thuật</h1><p role="status">{result.message}</p></main>;
}
