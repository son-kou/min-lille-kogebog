export function motifFor(category: string): string {
  const c = category.toLowerCase();
  if (/jul|højtid/.test(c)) return 'snow';
  if (/brød|bolle|morgenmad/.test(c)) return 'wheat';
  if (/kage|dessert|småkage|konfekt/.test(c)) return 'cake';
  if (/suppe/.test(c)) return 'bowl';
  if (/salat|tilbehør|sylt|konserv/.test(c)) return 'leaf';
  if (/drik/.test(c)) return 'cup';
  if (/fisk/.test(c)) return 'fish';
  if (/sauce|dressing/.test(c)) return 'pot';
  if (/aftensmad|frokost|snack|tapas/.test(c)) return 'pot';
  return 'sprig';
}
