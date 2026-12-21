import { ART, svg } from '../../lib/illustrations';
export function getStaticPaths() { return Object.keys(ART).map((name) => ({ params: { name } })); }
export function GET({ params }: { params: { name: string } }) {
  return new Response(svg(params.name), { headers: { 'Content-Type': 'image/svg+xml' } });
}
