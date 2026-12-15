# PNG cutout checks

Compare a downloaded product image with the file served by your shop. The command reads local PNGs and reports alpha counts, including nonzero pixels on the outer edge. No API key or upload is needed.

[Read the Nano Banana cutout guide](https://docs.page/Mr-ZhangBo/vezapi-png-alpha)

## Try it with Node.js 24

```sh
npm install --no-save --package-lock=false sharp@0.35.5
node --test check.test.mjs
node check.mjs original.png storefront.png
```

Use trusted, single-frame PNGs up to 16,777,216 pixels. Read the JSON lines on stdout and any decoding errors on stderr. Exit codes are 0 for candidates, 1 for inspection and 2 for errors. Inspect candidate images visually before approving them.

The fixtures are synthetic. The tests and checker run offline after dependency installation. This VezAPI example was written with AI assistance.
