import type { PublicationRecord } from './research';

function escapeBibtex(value: string): string {
  return value.replace(/&/g, '\\&');
}

function defaultCiteKey(pub: PublicationRecord): string {
  const firstAuthor = pub.authors[0]?.split(/\s+/)[0]?.toLowerCase().replace(/[^a-z]/g, '') || 'calcaterra';
  const year = pub.year ? String(pub.year) : 'nd';
  const word = pub.id.split('-')[0] || 'paper';
  return `${firstAuthor}${year}${word}`;
}

export function generateBibtex(pub: PublicationRecord): string {
  const entryType = pub.bibtex?.entryType ?? (pub.status === 'published' || pub.status === 'forthcoming' ? 'article' : 'unpublished');
  const key = pub.bibtex?.key ?? defaultCiteKey(pub);

  const authorList = pub.role === 'consortium'
    ? `${pub.authors.join(' and ')} and others`
    : pub.authors.join(' and ');

  const fields: Array<[string, string]> = [
    ['author', escapeBibtex(authorList)],
    ['title', `{${escapeBibtex(pub.title)}}`],
  ];

  if (pub.bibtex?.journal) {
    fields.push(['journal', escapeBibtex(pub.bibtex.journal)]);
  } else if (entryType === 'article' && pub.venue) {
    fields.push(['journal', escapeBibtex(pub.venue)]);
  }

  if (pub.year) {
    fields.push(['year', String(pub.year)]);
  }
  if (pub.bibtex?.volume) {
    fields.push(['volume', pub.bibtex.volume]);
  }
  if (pub.bibtex?.pages) {
    fields.push(['pages', pub.bibtex.pages.replace('-', '--')]);
  }
  if (pub.links.doi) {
    const cleanDoi = pub.links.doi.replace(/^https?:\/\/doi\.org\//i, '');
    fields.push(['doi', cleanDoi]);
  }
  const bestUrl = pub.links.doi ?? pub.links.ssrn ?? pub.links.brief ?? pub.links.explorer;
  if (bestUrl) {
    fields.push(['url', bestUrl]);
  }
  if (pub.bibtex?.note) {
    fields.push(['note', escapeBibtex(pub.bibtex.note)]);
  } else if (entryType === 'unpublished') {
    fields.push(['note', escapeBibtex(pub.venue ?? 'Working paper')]);
  }

  const lines = fields.map(([k, v]) => `  ${k} = {${v}}`);
  return `@${entryType}{${key},\n${lines.join(',\n')}\n}\n`;
}
