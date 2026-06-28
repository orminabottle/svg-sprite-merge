#!/usr/bin/env node
import { parseArgs } from 'node:util';

import { mergeIcons } from './sprite.ts';

const USAGE =
  'usage: sprite <icons-dir> [--out sprite.svg] [--prefix name] [--no-dedupe] [--json]';

export async function run(argv: string[]): Promise<number> {
  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        out: { type: 'string', default: 'sprite.svg' },
        prefix: { type: 'string' },
        'no-dedupe': { type: 'boolean', default: false },
        json: { type: 'boolean', default: false },
        help: { type: 'boolean', short: 'h', default: false },
      },
    });
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    console.error(USAGE);
    return 2;
  }

  const { values, positionals } = parsed;
  if (values.help) {
    console.log(USAGE);
    return 0;
  }
  if (positionals.length !== 1) {
    console.error(USAGE);
    return 2;
  }

  try {
    const index = await mergeIcons(positionals[0], values.out, {
      prefix: values.prefix,
      dedupe: !values['no-dedupe'],
    });
    if (values.json) {
      console.log(JSON.stringify({ out: values.out, icons: index }, null, 2));
    } else {
      console.log(`wrote ${index.length} symbols to ${values.out}`);
      for (const entry of index) {
        console.log(`  ${entry.id} <- ${entry.source}`);
      }
    }
    return 0;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 1;
  }
}

const invokedDirectly = process.argv[1]?.endsWith('cli.ts') ?? false;
if (invokedDirectly) {
  run(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  });
}
