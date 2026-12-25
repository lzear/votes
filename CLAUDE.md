# CLAUDE.md

Ranked voting library in `votes/`. `yarn qa` runs everything.

- `README.md` is a symlink to `votes/README.md`, the file: npm packs no symlink,
  and typedoc's index page reads it too.
- Keep the README short: what a method does, its options and its limits go in
  its JSDoc, which the README links to. `votes/UPGRADING.md` holds the move
  from 3.
- `@typescript/native` looks unused but provides `tsc` (TS 7); `typescript` is
  TS 6 for ESLint.
- npm trusted publishing is bound to `.github/workflows/main.yml`: don't rename
  it.
- Check a behavior change against the previous build:
  `git archive <sha> votes/src`, bundle it with esbuild, compare outputs on
  random profiles.
- `votes/src/invariants.test.ts` checks every method's invariants on random
  profiles, and the fairness criteria lzear.org's comparison says it meets: list
  a new method in the criteria it meets there.
- Round methods' `tieBreakers` input is internal: `Election` fills it with the
  methods after each, already built. Tests reach round traces through `firstRun`
  (`votes/src/test/test-utils.ts`).
- Betas publish from a clean local tree, no commit or push:
  `yarn lzear-prerelease beta [--publish]` (forge; a dry run without
  `--publish`; `npm login` first, npm asks for 2FA).
