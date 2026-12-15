import { getCollection, type CollectionEntry } from 'astro:content';

// Drafts show in `bun run dev` and on Cloudflare preview builds of any branch
// other than main, so a piece can be read on its preview URL before it ships.
// Builds of main (brianblandin.com) include published entries only.
const branch: string | undefined = import.meta.env.CF_PAGES_BRANCH;
const showDrafts = import.meta.env.DEV || (branch !== undefined && branch !== 'main');

type Name = 'work' | 'writing';

export async function listed<C extends Name>(name: C): Promise<CollectionEntry<C>[]> {
  const entries = await getCollection(name, (e) => showDrafts || e.data.status === 'published');
  return entries.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export function formatDate(d: Date): string {
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
}
