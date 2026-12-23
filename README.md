# rspack-repro

- [Rspack website](https://rspack.rs/)
- [Rspack repo](https://github.com/web-infra-dev/rspack)

A GitHub template for creating a Rspack minimal reproducible example.

webpack is included for comparing the outputs.

## Usages

`pnpm run build` would both run Rspack and webpack with config `./rspack.config.mjs`

- Rspack will emits output in `./rspack-dist`
- webpack will emits output in `./webpack-dist`

`./webpack-dist` and `./rspack-dist` are purposely not added to `.gitignore`.

It is recommended to commit these files so we quickly compare the outputs.

## Reproduction: stale `Stats` hash sent to a page that connects mid-build

`@rspack/dev-server` sends a newly connected page the hash from its stored `Stats`. In rspack that `Stats` is not a
snapshot, so while a build is running it reports the hash of the build in progress (`XXXX`) instead of the last
finished build.

```
pnpm install
pnpm repro          # @rspack/core 2.3.7 + @rspack/dev-server 2.2.4
pnpm repro:webpack  # same scenario with webpack + webpack-dev-server, for comparison
```

Both scripts start the dev server, wait for build 1, edit `repro-src/index.js` to start build 2 (held in `emit`
for 1.5 s) and connect a WebSocket client, like a page, while build 2 runs. They print every `hash` message.

- rspack: the first message is `XXXX` (sent while only build 1 is done).
- webpack: the first message is the hash of build 1, the last finished build.
