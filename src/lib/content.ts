import { getCollection, type CollectionEntry } from 'astro:content';

// Drafts show in `bun run dev` only; production builds include published entries.
const showDrafts = import.meta.env.DEV;

type Name = 'work' | 'writing';

export async function listed<C extends Name>(name: C): Promise<CollectionEntry<C>[]> {
  const entries = await getCollection(name, (e) => showDrafts || e.data.status === 'published');
  return entries.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export function formatDate(d: Date): string {
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
}
