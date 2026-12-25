#!/bin/sh

echo "Creating qdb website zip."
node build.mjs
cd build/
zip -r qdb-website.zip .
mv qdb-website.zip ../
cd ..
echo "Done."

