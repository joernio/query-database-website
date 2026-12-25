# Joern Query Database Website

The website is a single static page, created from `static/json/querydb.json` by a small script.
It needs Node.js 20 or newer and no packages.

## Build

```console
node build.mjs
```

This creates the website in `build`. To look at it, start any static web server, for example:

```console
python3 -m http.server 3005 --bind 127.0.0.1 --directory build
```

Without Node.js on your machine, build it in Docker:

```console
docker run --rm --network none -v "$PWD":/site -w /site node:24 node build.mjs
```

## Files

- `build.mjs`: creates `build`
- `src/page.mjs`: the HTML of the page
- `src/html.mjs`: escapes all values that are placed into the HTML
- `src/highlight.mjs`: syntax colors
- `src/labels.mjs`: readable names for languages and tags
- `src/site.js`: search, filters and sorting in the browser
- `src/site.css`: styles

## Update the queries

```console
./updateQdbJson.sh
```

The deployment does this by itself, every day and after each merge.
