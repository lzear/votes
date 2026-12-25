import type { Ranker } from './classes/method'
import {
  type ElectionMethod,
  type MethodTiebreaker,
  type Run,
  tiebreaker,
} from './classes/tiebreaker'
import type { Profile, Ranking } from './types'
import { deepFreeze, iterateRanking } from './utils'

/**
What one method of an `Election` did: the tiers it got, and those it left.
*/
export type StepResult<C extends string> = {
  /**
  The method's label: its `with()` option, or its class's.
  */
  readonly name: string
  /**
  The ranking the method started from: the previous step's `after`, or
  every candidate tied for the first method.
  */
  readonly before: Ranking<C>
  /**
  The ranking once the method re-ranked each tied tier of `before`.
  */
  readonly after: Ranking<C>
  /**
  The method's run on each tier it ranked.
  */
  readonly runs: readonly (Run<C> & { readonly candidates: readonly C[] })[]
}

/**
What `Election#result()` returns.
*/
export type ElectionResult<C extends string> = {
  /**
  The final ranking, after every method that ran.
  */
  readonly ranking: Ranking<C>
  /**
  One step per method that ran, in order: once no tie is left, the
  methods after do not run.
  */
  readonly steps: readonly StepResult<C>[]
}

/**
What `Election` takes: the input every method takes, and the methods.
*/
export type ElectionInput<C extends string> = Profile<C> & {
  /**
  At least one method: each class, or `Class.with(options)`. The first
  ranks the candidates, each next one re-ranks the tiers still tied.
  */
  methods: readonly [
    NoInfer<ElectionMethod<C>>,
    ...NoInfer<ElectionMethod<C>>[],
  ]
}

/**
Chains methods: the first ranks the candidates, each next one re-ranks the
tiers still tied. A round method breaks its round ties with the methods
after it.

A round tie they all leave goes out at once if no order of it changes who
wins. Otherwise the count stops, and those who win in some order tie first.
That search tries at most 10,000 sets of candidates and reads at most
1,000,000 ballots; past that, everyone still in the race ties first.

@example
```ts
new Election({
  candidates,
  ballots,
  methods: [InstantRunoff, Schulze, RandomCandidates.with({ rng })],
})
```
*/
export class Election<C extends string> implements Ranker<C> {
  private readonly input: ElectionInput<C>
  private candidates: readonly C[]
  private tiebreakers: MethodTiebreaker<C>[]
  private _result?: ElectionResult<C>

  constructor(input: ElectionInput<C>) {
    const { methods, ...profile } = input
    this.input = input
    this.candidates = [...new Set(profile.candidates)]
    // From the last, each built with those after it.
    let after: MethodTiebreaker<C>[] = []
    for (const m of methods.toReversed())
      after = [tiebreaker(m, profile, after), ...after]
    this.tiebreakers = after
  }

  /**
  The final ranking and each method's step, computed once: later calls
  return the same frozen object.
  */
  result(): ElectionResult<C> {
    if (this._result) return this._result

    const steps: StepResult<C>[] = []
    let current = this.candidates.length > 0 ? [this.candidates] : []
    for (const { name, run } of this.tiebreakers) {
      if (current.every((tier) => tier.length <= 1)) break
      const runs: StepResult<C>['runs'][number][] = []
      const after = current.flatMap((tier) => {
        if (tier.length <= 1) return [tier]
        const r = { candidates: tier, ...run(tier) }
        runs.push(r)
        return r.ranking
      })
      steps.push({ name, before: current, after, runs })
      current = after
    }

    this._result = deepFreeze({ ranking: current, steps })
    return this._result
  }

  /**
  The final ranking, after every method: `result().ranking`.
  */
  ranking(): Ranking<C> {
    return this.result().ranking
  }

  /**
  The same election, every method restricted to `candidates`, as each
  method's `restrict()` does.
  */
  restrict(candidates: readonly C[]): Election<C> {
    const election = new Election(this.input)
    election.candidates = [...new Set(candidates)]
    election.tiebreakers = this.tiebreakers.map((t) => t.restrict(candidates))
    return election
  }

  /**
  Ranking built by repeated wins: run the full election, record the
  winning tier, then re-run the whole election restricted to the remaining
  candidates for the next place, and so on. See `Method#iteratedRanking`.
  */
  iteratedRanking(): Ranking<C> {
    return iterateRanking(this)
  }
}
