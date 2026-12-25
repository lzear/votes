import { RoundBallotMethodTb } from '../../classes/round-ballot-method-tb'
import type { RoundOutcome } from '../../types'
import { config } from '../../utils/config'
import { sum } from '../../utils/sum'
import { matrixBordaScores } from '../borda'

/**
Round-level detail specific to Nanson: the Borda-score cutoff used to eliminate candidates.
*/
export type NansonInfo = {
  readonly average: number
}

/**
Each round eliminates the candidates whose Borda score is at most the
average. Scores come from the pairwise matrix, so a Condorcet winner always
wins.

#### Wikipedia: [Nanson's method](https://en.wikipedia.org/wiki/Nanson%27s_method)
*/
export class Nanson<C extends string> extends RoundBallotMethodTb<
  C,
  NansonInfo
> {
  public static readonly label = 'Nanson'

  /**
  @internal
  */
  protected round(candidates: readonly C[]): RoundOutcome<C, NansonInfo> {
    const scores = matrixBordaScores(this.matrix, this.ballots, candidates)
    const values = Object.values<number>(scores)
    const avg = sum(values) / values.length
    const info = { average: avg }

    const qualified = candidates.filter((c) => scores[c] > avg + config.EPSILON)
    const eliminated = candidates.filter(
      (c) => scores[c] <= avg + config.EPSILON,
    )

    if (qualified.length > 0) return { qualified, eliminated, scores, info }

    // Everyone is at the average: a complete tie, left to the tiebreakers.
    const tied = this.resolvePending(candidates)
    return {
      qualified: tied.qualified,
      eliminated: tied.eliminated,
      scores,
      info,
      ...(tied.tieBreakSteps.length > 0 && {
        tieBreakSteps: tied.tieBreakSteps,
      }),
    }
  }
}
