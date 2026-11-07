---
'votes': major
---

To move from 3.0.0, follow the README's section
[Upgrading from 3](https://github.com/lzear/votes#upgrading-from-3). Main
changes:

- Remove external dependency `javascript-lp-solver`.
- New `Election` class to chain methods: each re-ranks the tiers still tied, and
  round-based methods break their round ties with the methods after them.
  `Method.with()` passes options, such as `mode`: rank a tie among the tied
  candidates, everyone, or recursively. Traces name each method by its static
  `label`, or `with({ label })`'s.
- New `unrankedLast` option: by default unranked candidates join a ballot as one
  tied bottom tier; pass `false` to score only expressed preferences.
- Round-based methods report per-round details: scores, tie-break steps, and
  method-specific `info` (`CoombsInfo`, `NansonInfo`).
- Round-method `ranking()` now includes the winners tier.
- New `Schulze#strengths()` exposing the beatpath strength matrix.
- New `iteratedRanking()` on all methods and `Election`: fill each place by
  re-running the full method without the already-placed candidates, instead of
  using the method's own full ranking. `restrict()` is now public.
- New Condorcet Election Format parser and writer.
- Ranked pairs: fix infinite recursion on raw win-count matrices with wide ties.
