/** Helpers for single-row settings tables. */
export async function getSingleton<T>(delegate: any, defaults: Record<string, unknown>): Promise<T> {
  const row = await delegate.findFirst({ orderBy: { createdAt: 'asc' } });
  if (row) return row as T;
  return (await delegate.create({ data: defaults })) as T;
}

export async function updateSingleton<T>(delegate: any, data: Record<string, unknown>, defaults: Record<string, unknown>): Promise<T> {
  const row = await getSingleton<{ id: string }>(delegate, defaults);
  return (await delegate.update({ where: { id: row.id }, data })) as T;
}
