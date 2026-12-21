import { database } from '../../../server/account';
import { parseSearchFilters, searchCatalog, searchGroups, type SearchGroup } from '../../../server/catalog-search';

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const group = params.get('group') ?? 'product';
  const page = Number(params.get('page') ?? 1);
  if (!searchGroups.includes(group as SearchGroup) || !Number.isInteger(page) || page < 1 || page > 1000) {
    return Response.json({ error: 'Tham số tìm kiếm không hợp lệ.' }, { status: 400 });
  }
  return Response.json(await searchCatalog(database(), group as SearchGroup, params.get('q') ?? '', page, parseSearchFilters(params)));
}
