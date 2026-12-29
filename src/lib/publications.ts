import { getCollection } from 'astro:content';
import { sortPublications, type PublicationRecord } from './research';

export async function getAllPublications(): Promise<PublicationRecord[]> {
  const entries = await getCollection('publications');
  const records: PublicationRecord[] = entries.map((entry) => ({
    ...entry.data,
    id: entry.id,
    body: entry.body ?? '',
  }));
  return sortPublications(records);
}
