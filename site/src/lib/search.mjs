// Search and facets for the Danish cookbook. No external service or dependencies.
export function normalize(value = '') {
  return String(value ?? '').toLocaleLowerCase('da').normalize('NFC')
    .replace(/æ/g, 'ae').replace(/ø/g, 'oe').replace(/å/g, 'aa')
    .normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

// Only equivalent labels; do not infer dietary attributes or merge broader categories.
const groups = [
  ['æbler', 'æble'], ['gulerødder', 'gulerod'], ['tomater', 'tomat'],
  ['champignon', 'champignoner'], ['pandekager', 'pandekage'],
  ['makroner', 'makron'], ['kammerjunkere', 'kammerjunker'],
  ['skildpadder', 'skildpadde'], ['brownies', 'brownie'],
  ['hurtig', 'hurtigt'], ['nem', 'nemt'], ['klassisk', 'klassiker'],
  ['koldhævning', 'koldhævet'], ['flødesovs', 'flødesauce'],
  ['brun sovs', 'brun sauce'], ['hakket kød', 'hakkekød'],
  ['cheesecake', 'ostekage'],
];
const canonical = new Map(groups.flatMap(g => g.map(v => [normalize(v), normalize(g[0])])));
const labels = new Map(groups.map(g => [normalize(g[0]), g[0]]));
const alternatives = new Map();
for (const g of [...groups, ['kartoffel', 'kartofler'], ['kylling', 'kyllinger'],
  ['sovs', 'sauce']]) {
  const values = g.map(normalize);
  // For query expansion only: each alternative is a possible spelling/form.
  for (const v of values) alternatives.set(v, [...new Set([...(alternatives.get(v) ?? [v]), ...values])]);
}

// Broader ingredient queries can find named compounds, but never expand a
// specific dish (e.g. risalamande) back to every recipe containing rice.
for (const g of [
  ['æg', 'ægge', 'æggene'], ['ris', 'risengrød', 'risalamande', 'risotto', 'risnudler', 'risene'],
  ['and', 'andesteg', 'andebryst', 'andelår'], ['ost', 'oste', 'osten'],
  ['løg', 'løget', 'løgene', 'rødløg', 'forårsløg', 'perleløg', 'skalotteløg'],
]) alternatives.set(normalize(g[0]), g.map(normalize));
const shortExact = new Set(['ris', 'and', 'æg', 'ost', 'løg'].map(normalize));

export const tagKey = value => canonical.get(normalize(value)) ?? normalize(value);
export const tagLabel = value => labels.get(tagKey(value)) ?? String(value).trim().toLocaleLowerCase('da');
export const tagKeys = values => [...new Set(values.map(tagKey).filter(Boolean))];

const stopwords = new Set(['og', 'med', 'af', 'i', 'til', 'en', 'et', 'den', 'det', 'de', 'the', 'with', 'and']);
const tokens = v => normalize(v).split(' ').filter(Boolean);
const forms = word => alternatives.get(word) ?? [word];

export function queryTokens(query) {
  const all = tokens(query);
  const meaningful = all.filter(t => !stopwords.has(t) || t === 'and');
  return meaningful.length ? [...new Set(meaningful)] : [...new Set(all)];
}

export function searchEntry({ title, originalTitle, category, tags = [], ingredients = [], summary = '' }) {
  // Field boundaries are intentional. Never match different words by concatenating fields.
  const field = (values, weight) => {
    const text = values.map(normalize).filter(Boolean);
    return { weight, text, words: [...new Set(text.flatMap(v => v.split(' ')))] };
  };
  return {
    tags: tagKeys(tags),
    fields: [field([title], 100), field([originalTitle], 87), field(tags, 73),
      field(ingredients, 52), field([category], 45), field([summary], 24)],
  };
}

function direct(query, word) {
  if (query === word) return 1;
  if (shortExact.has(query)) return 0;
  if (query.length >= 3 && word.startsWith(query)) return .83;
  // Long ingredient stems in Danish compounds e.g. citron in citronkylling.
  // Don't treat short ingredients (ris, and, æg) as arbitrary substrings.
  if (query.length >= 4 && word.includes(query)) return .66;
  return 0;
}

// Optimal string alignment distance; also handles adjacent transpositions.
function distance(a, b) {
  const rows = [Array.from({ length: b.length + 1 }, (_, i) => i)];
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(row[j - 1] + 1, rows[i - 1][j] + 1, rows[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        row[j] = Math.min(row[j], rows[i - 2][j - 2] + 1);
    }
    rows.push(row);
  }
  return rows[a.length][b.length];
}

// Cache matches per query: 348 recipes share a large number of ingredient words.
function matcher(fuzzy) {
  const memo = new Map();
  return (q, w) => {
    const key = q + '\0' + w;
    if (memo.has(key)) return memo.get(key);
    let best = 0;
    for (const v of forms(q)) {
      const penalty = v === q ? 1 : .9;
      best = Math.max(best, direct(v, w) * penalty);
      if (fuzzy && best === 0 && !shortExact.has(v) && v.length >= 4 && w.length >= 4) {
        const limit = v.length >= 9 ? 2 : 1;
        if (Math.abs(v.length - w.length) <= limit) {
          const d = distance(v, w);
          if (d <= limit) best = Math.max(best, (.52 - d * .10) * penalty);
        }
      }
    }
    memo.set(key, best);
    return best;
  };
}

function scorer(query, fuzzy) {
  const qs = queryTokens(query);
  const phrase = normalize(query);
  const match = matcher(fuzzy);
  return entry => {
    if (!qs.length) return 0;
    let score = 0;
    for (const q of qs) {
      let best = 0;
      for (const field of entry.fields) {
        for (const word of field.words) best = Math.max(best, match(q, word) * field.weight);
      }
      if (!best) return null;
      score += best;
    }
    if (phrase) {
      const title = entry.fields[0].text[0] ?? '';
      if (title === phrase) score += 240;
      else if (title.startsWith(phrase + ' ')) score += 110;
      else if (title.includes(phrase)) score += 65;
    }
    return score;
  };
}

// Prefer reliable matches. Only widen to typo matches if the query has no direct hits.
export function searchRecipes(entries, query) {
  const words = queryTokens(query);
  if (!words.length) return { fuzzy: false, scores: entries.map(() => 0) };
  const exact = scorer(query, false);
  let scores = entries.map(exact);
  if (scores.some(s => s !== null)) return { fuzzy: false, scores };
  const approx = scorer(query, true);
  scores = entries.map(approx);
  return { fuzzy: scores.some(s => s !== null), scores };
}

export function matchesTags(entry, selected) {
  return [...selected].every(t => entry.tags.includes(t));
}
