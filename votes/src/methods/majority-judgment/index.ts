/* eslint-disable @typescript-eslint/no-non-null-assertion */

import { Method } from '../../classes/method'
import type { Ballot, Matrix, Ranking, ScoreObject } from '../../types'
import { deepFreeze, matrixFromBallots, weightOf } from '../../utils'
import { config } from '../../utils/config'
import { positiveInteger } from '../../utils/options'
import { sum } from '../../utils/sum'

/**
Votes per grade, best grade first.
*/
export type Judgments<C extends string> = Readonly<Record<C, readonly number[]>>

const makeJudgement = <C extends string>(
  candidates: readonly C[],
  ballots: Ballot<C>[],
  grades: number,
): Judgments<C> => {
  const judgments = Object.fromEntries(
    candidates.map((c) => [c, Array.from({ length: grades }, () => 0)]),
  ) as Record<C, number[]>

  for (const ballot of ballots)
    for (const [grade, rank] of ballot.ranking.entries())
      for (const can of rank) judgments[can][grade]! += weightOf(ballot)

  return judgments
}

/**
The majority grade: the best grade a majority awards, i.e. the first whose
running total passes half the votes. With an even split that is the worse of
the two middle grades. -1 without votes.
*/
export const getMedian = (judgement: readonly number[]): number => {
  const half = sum(judgement) / 2
  let total = 0
  return judgement.findIndex((w) => (total += w) > half + config.EPSILON)
}

/**
Balinski–Laraki's majority value: the majority grade, then the majority
grade once one vote at that grade is taken away, and so on, as runs of
[grade, votes it lasts].
*/
const majorityValue = (judgement: readonly number[]): [number, number][] => {
  const w = [...judgement]
  const runs: [number, number][] = []
  for (let g = getMedian(w); g !== -1; g = getMedian(w)) {
    const better = sum(w.slice(0, g))
    const worse = sum(w.slice(g + 1))
    // Votes that can go before the majority grade worsens, or improves.
    const lasts = Math.min(
      better + w[g]! - worse,
      w[g]! + worse - better + 1,
      w[g]!,
    )
    runs.push([g, lasts])
    w[g]! -= lasts
  }
  return runs
}

// Lexicographic, better grade first; running out of votes counts as worst.
const compareValues = (a: [number, number][], b: [number, number][]) => {
  let [i, j] = [0, 0]
  let [leftA, leftB] = [a[0]?.[1] ?? 0, b[0]?.[1] ?? 0]
  while (i < a.length && j < b.length) {
    if (a[i]![0] !== b[j]![0]) return a[i]![0] - b[j]![0]
    const step = Math.min(leftA, leftB)
    leftA -= step
    leftB -= step
    if (leftA <= 0) leftA = a[++i]?.[1] ?? 0
    if (leftB <= 0) leftB = b[++j]?.[1] ?? 0
  }
  return (i < a.length ? 0 : 1) - (j < b.length ? 0 : 1)
}

/**
Ranks by majority grade, ties broken by Balinski–Laraki's majority value.
A ballot's tiers are its grades, best first. Ties are broken one vote at a
time, so give it whole weights.

#### Wikipedia: [Majority judgment](https://en.wikipedia.org/wiki/Majority_judgment)
*/
export class MajorityJudgment<C extends string> extends Method<C> {
  public static readonly label = 'MajorityJudgment'

  private _judgments: Judgments<C> | undefined
  private _matrix?: Matrix<C>
  // Ballots keep their empty tiers, unlike BallotMethod's: a tier's index is
  // its grade.
  private readonly gradeBallots: Ballot<C>[]
  private readonly unrankedLast: boolean
  private readonly countBlank: boolean
  /**
  Number of grades: the `grades` option.
  */
  public readonly grades: number

  constructor(i: {
    ballots: readonly Ballot<C>[]
    candidates: readonly C[]
    /**
    Number of grades, best first (default 6). A ballot tier's index is its
    grade.
    */
    grades?: number | undefined
    /**
    Whether a ballot that grades someone gives the candidates it leaves out
    the worst grade (default true). Pass false to count only given grades.
    */
    unrankedLast?: boolean | undefined
    /**
    Whether a ballot that grades no one gives everyone the worst grade too,
    with `unrankedLast` (default false).
    */
    countBlank?: boolean | undefined
    /**
    Whether a ballot ranked past the worst grade gives its ranks from the
    worst grade on that grade (default false: it throws).
    */
    clampGrades?: boolean | undefined
  }) {
    super(i.candidates)
    this.grades = positiveInteger('grades', i.grades ?? 6)
    this.unrankedLast = i.unrankedLast ?? true
    this.countBlank = i.countBlank ?? false
    const g = this.grades
    this.gradeBallots = i.ballots.map((b) => {
      const ranks =
        i.clampGrades && b.ranking.length > g
          ? [...b.ranking.slice(0, g - 1), b.ranking.slice(g - 1).flat()]
          : b.ranking
      // A candidate gets one grade per ballot, its best.
      const left = new Set(this.candidates)
      const ranking = ranks.map((rank) => rank.filter((c) => left.delete(c)))
      const worst = ranking.findLastIndex((rank) => rank.length > 0)
      if (worst >= this.grades)
        throw new RangeError(
          `Grade ${worst + 1} given, but there are ${this.grades} grades`,
        )
      // Those it leaves out get the worst grade, unless it grades no one and
      // blank ballots don't count.
      const counts = worst !== -1 || this.countBlank
      if (counts && left.size > 0 && this.unrankedLast) {
        while (ranking.length < this.grades) ranking.push([])
        ranking[this.grades - 1]!.push(...left)
      }
      return { ...b, ranking }
    })
  }

  /**
  Each candidate's votes per grade, best grade first.
  */
  public judgments(): Judgments<C> {
    this._judgments ??= deepFreeze(
      makeJudgement(this.candidates, this.gradeBallots, this.grades),
    )
    return this._judgments
  }

  /**
  Each candidate's majority grade, its median: an index into the grades,
  0 the best, -1 without votes.
  */
  public medians(): ScoreObject<C> {
    const judgments = this.judgments()
    return Object.fromEntries(
      this.candidates.map((c) => [c, getMedian(judgments[c])]),
    ) as ScoreObject<C>
  }

  public ranking(): Ranking<C> {
    const judgments = this.judgments()
    const values = new Map(
      this.candidates.map((c) => [c, majorityValue(judgments[c])]),
    )
    const compare = (a: C, b: C) =>
      compareValues(values.get(a)!, values.get(b)!)
    const tiers: C[][] = []
    for (const c of this.candidates.toSorted(compare)) {
      const last = tiers.at(-1)
      if (last && compare(last[0]!, c) === 0) last.push(c)
      else tiers.push([c])
    }
    return tiers
  }

  /**
  The same grades, among `candidates` only: unlike other ballot methods, it
  does not count afresh, as a grade does not depend on who else runs. With
  `unrankedLast`, those a ballot left out keep its worst grade, even if it
  graded none of `candidates`.
  */
  public restrict(candidates: readonly C[]): this {
    type Ctor = new (
      i: ConstructorParameters<typeof MajorityJudgment<C>>[0],
    ) => this
    return new (this.constructor as Ctor)({
      ballots: this.gradeBallots,
      candidates,
      grades: this.grades,
      unrankedLast: this.unrankedLast,
      countBlank: this.countBlank,
    })
  }

  get matrix(): Matrix<C> {
    this._matrix ??= deepFreeze(
      matrixFromBallots(this.gradeBallots, this.candidates, this.unrankedLast),
    )
    return this._matrix
  }
}
