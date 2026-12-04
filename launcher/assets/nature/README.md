# Nature wallpapers

Settings → Backgrounds → **Nature photos** lists eight photos from this folder:
`peaks`, `lake`, `coast`, `forest`, `desert`, `aurora`, `canyon` and `glacier`, each as
`<name>.jpg` (1920 px wide) with a small `thumbs/<name>.jpg` for its swatch.

The photos are not stored in the source. Download them, with their credits, from the
Featured pictures of Wikimedia Commons:

```sh
npm run wallpapers:nature
```

The script accepts only public-domain, CC0, CC BY and CC BY-SA files and writes each
author, licence and source page to `CREDITS.md` and `MANIFEST.json`. Use `--list` to see
the candidates and `--pick peaks="File:Example.jpg"` to choose a specific file.
Build the launcher after downloading so the photos are packaged.
