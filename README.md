# svg-sprite-merge

Merge a folder of SVG icons into one `<symbol>` sprite and print an index of what was kept.

```sh
node --experimental-strip-types src/cli.ts icons/ --out sprite.svg
```

Each icon id comes from its `id` attribute, falling back to the file name. Duplicate ids are dropped unless you pass `--no-dedupe`.

Run the tests with `node --test --experimental-strip-types tests/`.
