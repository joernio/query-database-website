# Joern Query Database Website

## Installation

```console
yarn install
```

## Local Development

```console
yarn start
```

This command starts a local development server and open up a browser window. Most changes are reflected live without having to restart the server.

## Build

```console
yarn build
```

<<<<<<< Updated upstream
This command generates static content into the `build` directory and can be served using any static contents hosting service.
=======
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

The deployment does this by itself, every Monday and after each merge.
>>>>>>> Stashed changes
