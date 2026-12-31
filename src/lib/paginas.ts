/** O Supabase devolve no máximo mil linhas por pedido e não avisa. Lê em páginas até acabar (ou até `maximo`). */
export async function tudo<T>(
  // biome-ignore lint/suspicious/noExplicitAny: qualquer consulta do Supabase
  montar: () => any,
  maximo = 40_000,
): Promise<T[]> {
  const linhas: T[] = [];
  for (let i = 0; i < maximo; i += 1000) {
    const { data, error } = await montar().range(i, i + 999);
    if (error) throw new Error(error.message);
    linhas.push(...((data ?? []) as T[]));
    if ((data?.length ?? 0) < 1000) break;
  }
  return linhas;
}
