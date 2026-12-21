// Build-time JSON Schema validation of the public recipe export.
// --release additionally refuses synthetic fixtures and requires the real curated export.
import fs from 'node:fs';
import path from 'node:path';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';

const release = process.argv.includes('--release');
const root = process.cwd();
const real = path.join(root, 'data', 'recipes.json');
const fixture = path.join(root, 'fixtures', 'recipes.synthetic.json');
const file = process.env.MLK_DATA === 'fixtures' ? fixture : (fs.existsSync(real) ? real : fixture);
if (release && file !== real) { console.error('release build requires data/recipes.json (real curated export)'); process.exit(1); }

const schema = JSON.parse(fs.readFileSync(path.join(root, '..', 'schemas', 'recipe-public.schema.json'), 'utf8'));
const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
const validate = ajv.compile(schema);
const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
const recipes = Array.isArray(parsed) ? parsed : parsed.recipes;
let errors = 0;
const slugs = new Set(), ids = new Set();
for (const r of recipes) {
  if (!validate(r)) { errors++; console.error(`${r.id ?? '?'}: ${ajv.errorsText(validate.errors)}`); }
  if (slugs.has(r.slug)) { errors++; console.error(`duplicate slug ${r.slug}`); }
  if (ids.has(r.id)) { errors++; console.error(`duplicate id ${r.id}`); }
  slugs.add(r.slug); ids.add(r.id);
  if (release && r.is_synthetic_fixture) { errors++; console.error(`${r.id}: synthetic fixture in release data`); }
  for (const g of r.ingredient_groups ?? []) for (const it of g.items) {
    if (it.value != null && it.quantity == null) { errors++; console.error(`${r.id}: numeric value without written quantity`); }
  }
}
console.log(`${path.basename(file)}: ${recipes.length} recipes, ${errors} problems${file === fixture ? ' (SYNTHETIC FIXTURES)' : ''}`);
process.exit(errors ? 1 : 0);
