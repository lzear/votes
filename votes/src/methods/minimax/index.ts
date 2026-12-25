/* eslint-disable @typescript-eslint/no-non-null-assertion */
import { MatrixScoreMethod } from '../../classes/matrix-score-method'
import type { Matrix, Profile, ScoreObject } from '../../types'
import { oneOf } from '../../utils/options'
import { type Strength, STRENGTHS } from '../../utils/strength'

/**
How `Minimax` measures a defeat of x by y: by the margin, y's votes over x
minus x's over y (`'margins'`, the default); by y's votes over x if y wins,
else 0 (`'winning-votes'`); or by y's votes over x, win or lose
(`'pairwise-opposition'`).
*/
export type MinimaxStrength = Strength | 'pairwise-opposition'

const scoreXY: Record<
  MinimaxStrength,
  (xOverY: number, yOverX: number) => number
> = {
  margins: (xOverY, yOverX) => xOverY - yOverX, // default
  'pairwise-opposition': (xOverY) => xOverY,
  'winning-votes': (xOverY, yOverX) => (xOverY > yOverX ? xOverY : 0),
}

/**
A candidate's worst result: the largest `defeat` (as `strength` measures it,
negative when it wins every duel by margins) and the `opponents` inflicting
it.
*/
export type WorstDefeat<C extends string> = {
  readonly opponents: readonly C[]
  readonly defeat: number
}

const computeWorstDefeats = <C extends string>(
  matrix: Matrix<C>,
  strength: MinimaxStrength,
  excludeTies: boolean,
): Readonly<Record<C, WorstDefeat<C>>> =>
  Object.fromEntries<WorstDefeat<C>>(
    matrix.candidates.map((candidate, c1Index): [C, WorstDefeat<C>] => {
      // Opponent, votes against, votes for in each duel.
      const duels = matrix.array[c1Index]!.flatMap(
        (yOverX, c2Index): [C, number, number][] =>
          c2Index === c1Index
            ? []
            : [
                [
                  matrix.candidates[c2Index]!,
                  matrix.array[c2Index]![c1Index]!,
                  yOverX,
                ],
              ],
      )
      // Ties left out, unless they are all there is.
      const counted =
        excludeTies && duels.some(([, x, y]) => x !== y)
          ? duels.filter(([, x, y]) => x !== y)
          : duels
      const defeats = counted.map(
        ([opponent, x, y]) => [opponent, scoreXY[strength](x, y)] as const,
      )
      const defeat = Math.max(...defeats.map(([, d]) => d))
      return [
        candidate,
        {
          opponents: defeats.filter(([, d]) => d === defeat).map(([o]) => o),
          defeat,
        },
      ]
    }),
  ) as Readonly<Record<C, WorstDefeat<C>>>

/**
The candidate whose worst defeat is the smallest wins. Scores are minus each
candidate's worst defeat, measured by `strength`.

#### Wikipedia: [Minimax Condorcet method](https://en.wikipedia.org/wiki/Minimax_Condorcet_method)
*/
export class Minimax<C extends string> extends MatrixScoreMethod<C> {
  public static readonly label: string = 'Minimax'

  /**
  How it measures a defeat: the `strength` option.
  */
  public readonly strength: MinimaxStrength
  /**
  Whether it leaves tied duels out: the `excludeTies` option.
  */
  public readonly excludeTies: boolean

  constructor(
    i: (Matrix<C> | Profile<C>) & {
      /**
      How to measure a defeat (default `'margins'`).
      */
      strength?: MinimaxStrength | undefined
      /**
      Whether to leave tied duels out of a candidate's worst defeat
      (default false), unless every duel of theirs is a tie.
      */
      excludeTies?: boolean | undefined
    },
  ) {
    super(i)
    this.strength = oneOf('strength', i.strength ?? 'margins', [
      ...STRENGTHS,
      'pairwise-opposition',
    ])
    this.excludeTies = i.excludeTies ?? false
  }

  public scores(): ScoreObject<C> {
    return Object.fromEntries(
      Object.entries<WorstDefeat<C>>(this.worstDefeats()).map(([c, w]) => [
        c,
        -w.defeat,
      ]),
    ) as ScoreObject<C>
  }

  /**
  Each candidate's worst defeat and who inflicts it: Minimax scores it,
  negated.
  */
  public worstDefeats(): Readonly<Record<C, WorstDefeat<C>>> {
    return computeWorstDefeats(this.matrix, this.strength, this.excludeTies)
  }
}
