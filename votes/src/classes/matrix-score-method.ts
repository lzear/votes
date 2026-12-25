import type { Matrix, Profile } from '../types'
import { deepFreeze } from '../utils/freeze'
import { subMatrix, toMatrix } from '../utils/make-matrix'
import { ScoreMethod, type Scorer } from './score-method'

export type Matrixer<C extends string> = {
  matrix: Matrix<C>
}

/**
Score method for which the matrix of duels is enough: it takes one, or
builds it from ballots.
*/
export abstract class MatrixScoreMethod<C extends string>
  extends ScoreMethod<C>
  implements Scorer<C>, Matrixer<C>
{
  private readonly _matrix: Matrix<C>
  // With the subclass's own options (Minimax's strength, …), which restrict()
  // passes back along with a smaller matrix.
  private readonly input: Matrix<C> | Profile<C>

  constructor(input: Matrix<C> | Profile<C>) {
    super(input.candidates)
    this._matrix = deepFreeze(toMatrix(input))
    this.input = input
  }

  /**
  The matrix of duels: the one given, or the one the ballots make.
  */
  get matrix(): Matrix<C> {
    return this._matrix
  }

  restrict(candidates: readonly C[]): this {
    type Ctor = new (matrix: Matrix<C>) => this
    return new (this.constructor as Ctor)({
      ...this.input,
      ...subMatrix(this.matrix, candidates),
    })
  }
}
