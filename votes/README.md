# votes

[![npm](https://img.shields.io/npm/v/votes)](https://www.npmjs.com/package/votes)
[![CI](https://github.com/lzear/votes/actions/workflows/main.yml/badge.svg)](https://github.com/lzear/votes/actions/workflows/main.yml)
[![license](https://img.shields.io/github/license/lzear/votes)](https://github.com/lzear/votes/blob/main/LICENSE)

34 ranked voting methods in TypeScript, with no dependencies.

[API docs](https://lzear.github.io/votes/) ·
[Upgrading from 3](https://github.com/lzear/votes/blob/main/votes/UPGRADING.md)
· [Changelog](https://github.com/lzear/votes/blob/main/votes/CHANGELOG.md)

## Install

```sh
npm install votes
```

Needs Node 22.12+ or 24+. For TypeScript, use 5.4 or later and set
`moduleResolution` to `nodenext` or `bundler`. Browsers can import
`https://cdn.jsdelivr.net/npm/votes@4/dist/index.js` as a module.

## Usage

```typescript
import { Borda } from 'votes'

const borda = new Borda({
  candidates: ['Lion', 'Bear', 'Sheep'],
  ballots: [
    { ranking: [['Lion'], ['Bear'], ['Sheep']], weight: 4 },
    { ranking: [['Sheep'], ['Bear'], ['Lion']], weight: 3 },
    { ranking: [['Bear', 'Sheep'], ['Lion']], weight: 2 },
  ],
})

borda.ranking() // [['Bear'], ['Sheep'], ['Lion']]
borda.scores() // { Lion: 17, Bear: 19, Sheep: 18 }
```

A ballot ranks candidates from best to worst. Candidates in the same group are
tied, and `weight` is how many voters cast that ballot (1 by default).

Candidates left off a ballot are tied for last. Pass `unrankedLast: false` to
ignore them instead. Official instant-runoff counts do that; in other methods it
can change who wins.

## Methods

- **One count**: `FirstPastThePost`, `AntiPlurality`, `Approval`, `Borda`,
  `Bucklin`, `AbsoluteMajority`, `MajorityJudgment`
- **Elimination rounds**: `InstantRunoff`, `TwoRoundRunoff`,
  `SupplementaryVote`, `BottomTwoRunoff`, `Coombs`, `Baldwin`, `Nanson`
- **Pairwise**: `Schulze`, `RankedPairs`, `Minimax`, `MinimaxTD`, `Copeland`,
  `Kemeny`, `Smith`, `SplitCycle`, `StableVoting`
- **Pairwise mixed with another method**: `Black`, `Benham`, `Woodall`,
  `SmithInstantRunoff`, `TidemanAlternative`
- **Random**: `MaximalLotteries`, `RandomizedCondorcet`, `RandomDictator`,
  `RandomCandidates`
- **Fixed order, to break ties**: `CandidateOrder`, `Dictator`

They all have `ranking()`. Depending on the method, there is also `scores()`,
`rounds()` or `probabilities()`. The [API docs](https://lzear.github.io/votes/)
describe each one and its options.

If you only have pairwise counts, the nine methods on the Pairwise line,
`MaximalLotteries` and `RandomizedCondorcet` accept them:
`new Schulze({ candidates, array })`, where `array[i][j]` is how many voters
prefer candidate `i` to candidate `j`.

`Kemeny` and `StableVoting` get slow with many candidates, so they throw above
20 unless you raise `maxCandidates`.

## Breaking ties

`Election` runs several methods in order. Each one ranks the candidates that the
previous ones left tied.

```typescript
import {
  Election,
  InstantRunoff,
  RandomCandidates,
  rngGenerator,
  Schulze,
} from 'votes'

const election = new Election({
  candidates,
  ballots,
  methods: [
    InstantRunoff,
    Schulze,
    RandomCandidates.with({ rng: rngGenerator('seed') }),
  ],
})

election.ranking()
election.result() // the ranking, and what each method did
```

Here, Schulze and then the random draw also settle ties for last place during
the instant-runoff rounds.

## Other functions

`iteratedRanking()`, on every method, finds the winner, removes them and counts
again for the next place.

`parseCondorcetElectionFormat` and `stringifyCondorcetElectionFormat` read and
write
[`.cvotes` files](https://github.com/CondorcetVote/CondorcetElectionFormat).

`matrixFromBallots`, `smithSet`, `condorcetWinner` and the rest are in the
[API docs](https://lzear.github.io/votes/modules.html).
