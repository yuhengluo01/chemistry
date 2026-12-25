#!/bin/bash
# kit/build.sh <slug>
cd "$(dirname "$(readlink -f "$0")")/../ep/$1" && ../../node_modules/.bin/esbuild main.js --bundle --minify --outfile=bundle.js --log-level=error && echo built
