import type { APIRoute } from 'astro';
import { generateBibtex } from '../../lib/bibtex';
import { getAllPublications } from '../../lib/publications';

export async function getStaticPaths() {
  const publications = await getAllPublications();
  return publications.map((pub) => ({
    params: { slug: pub.id },
    props: { pub },
  }));
}

export const GET: APIRoute = ({ props }) => {
  const bibtex = generateBibtex(props.pub);
  return new Response(bibtex, {
    headers: {
      'Content-Type': 'application/x-bibtex; charset=utf-8',
    },
  });
};
