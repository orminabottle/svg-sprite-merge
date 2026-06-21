import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export interface IconSource {
  id: string;
  viewBox: string;
  body: string;
  source: string;
}

export interface SpriteOptions {
  prefix?: string;
  dedupe?: boolean;
}

export interface SpriteIndexEntry {
  id: string;
  viewBox: string;
  source: string;
}

const OPEN_TAG = /<svg\b([^>]*)>/i;
const CLOSE_TAG = /<\/svg>\s*$/i;
const ATTRIBUTE = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*"([^"]*)"/g;

/** Turn a file name or id attribute into a css-safe symbol id. */
export function slugify(value: string): string {
  const cleaned = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned.length > 0 ? cleaned : 'icon';
}

/** Collect the attributes of a single opening tag into a plain object. */
export function readAttributes(tag: string): Record<string, string> {
  const attributes: Record<string, string> = {};
  for (const match of tag.matchAll(ATTRIBUTE)) {
    attributes[match[1]] = match[2];
  }
  return attributes;
}

/** Parse one svg file into the pieces a <symbol> needs. */
export function parseIcon(raw: string, source: string, options: SpriteOptions = {}): IconSource {
  const open = raw.match(OPEN_TAG);
  const close = raw.match(CLOSE_TAG);
  if (!open || !close) {
    throw new Error(`expected a single svg root in ${source}`);
  }
  const attributes = readAttributes(open[1]);
  const viewBox = attributes.viewBox ?? attributes.viewbox ?? '0 0 24 24';
  const base = attributes.id ?? source.replace(/\.svg$/i, '');
  const slug = slugify(base);
  const id = options.prefix ? `${options.prefix}-${slug}` : slug;
  const bodyStart = raw.indexOf(open[0]) + open[0].length;
  const bodyEnd = raw.lastIndexOf('</svg>');
  const body = raw.slice(bodyStart, bodyEnd).trim();
  if (body.length === 0) {
    throw new Error(`empty svg body in ${source}`);
  }
  return { id, viewBox, body, source };
}

/** Render one icon as a symbol block. */
export function renderSymbol(icon: IconSource): string {
  return [
    `  <symbol id="${icon.id}" viewBox="${icon.viewBox}">`,
    `    ${icon.body}`,
    '  </symbol>',
  ].join('\n');
}

/** Wrap every icon into a hidden sprite, dropping repeated ids by default. */
export function renderSprite(icons: IconSource[], options: SpriteOptions = {}): string {
  const seen = new Set<string>();
  const symbols: string[] = [];
  for (const icon of icons) {
    if (options.dedupe !== false) {
      if (seen.has(icon.id)) continue;
      seen.add(icon.id);
    }
    symbols.push(renderSymbol(icon));
  }
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" style="display:none">',
    ...symbols,
    '</svg>',
    '',
  ].join('\n');
}

/** Build the printed index of ids, viewBoxes and source files. */
export function buildIndex(icons: IconSource[]): SpriteIndexEntry[] {
  return icons.map((icon) => ({ id: icon.id, viewBox: icon.viewBox, source: icon.source }));
}

/** Read every svg in a directory in stable file-name order. */
export async function loadIcons(dir: string, options: SpriteOptions = {}): Promise<IconSource[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith('.svg'))
    .map((entry) => entry.name)
    .sort();
  const icons: IconSource[] = [];
  for (const file of files) {
    const raw = await readFile(join(dir, file), 'utf8');
    icons.push(parseIcon(raw, file, options));
  }
  return icons;
}

/** Merge a directory into a sprite file and return the index. */
export async function mergeIcons(
  dir: string,
  out: string,
  options: SpriteOptions = {},
): Promise<SpriteIndexEntry[]> {
  const icons = await loadIcons(dir, options);
  if (icons.length === 0) {
    throw new Error(`no svg files found in ${dir}`);
  }
  await writeFile(out, renderSprite(icons, options), 'utf8');
  return buildIndex(icons);
}
