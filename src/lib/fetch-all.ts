const PAGE_SIZE = 1000

/**
 * Supabase silently caps each response (1000 rows by default). Reading until
 * an empty page stays correct even if the project's cap is lower.
 */
export async function fetchAll<T>(
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  const all: T[] = []
  for (;;) {
    const { data, error } = await page(all.length, all.length + PAGE_SIZE - 1)
    if (error) throw error
    if (!data || data.length === 0) return all
    all.push(...data)
  }
}
