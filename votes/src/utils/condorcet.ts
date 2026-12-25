/* eslint-disable @typescript-eslint/no-non-null-assertion */

import type { Matrix, Profile } from '../types'
import { makeAntisymmetric, toMatrix } from './make-matrix'

export const findSmithSet = <C extends string>(
  _matrix: Matrix<C>,
): Matrix<C> => {
  const { candidates, array } = makeAntisymmetric(_matrix)
  const dominatingDirectList = candidates.map((_c, k) =>
    array[k]!.map((_v, k2) => k2).filter((k2) => array[k]![k2]! >= 0),
  )
  const dominatingList = candidates.map((_c, k) => {
    const dominating = new Set([k])
    const toCheck = [k]
    while (toCheck.length > 0) {
      const dd = dominatingDirectList[toCheck.pop()!]!
      for (const d of dd)
        if (!dominating.has(d)) {
          dominating.add(d)
          toCheck.push(d)
        }
    }

    return dominating.size === candidates.length
  })

  return {
    array: array
      .filter((_row, k1) => dominatingList[k1])
      .map((row) => row.filter((_v, k2) => dominatingList[k2])),
    candidates: candidates.filter((_c, k) => dominatingList[k]),
  }
}

/**
The smallest set of candidates who each beat everyone outside it.
*/
export const smithSet = <C extends string>(
  input: Matrix<C> | Profile<C>,
): readonly C[] => [...findSmithSet(toMatrix(input)).candidates]

/**
The candidate who beats every other one head-to-head, if any.
*/
export const condorcetWinner = <C extends string>(
  input: Matrix<C> | Profile<C>,
): C | undefined => {
  const { array, candidates } = toMatrix(input)
  return candidates.find((_c, i) =>
    array[i]!.every((v, j) => i === j || v > array[j]![i]!),
  )
}
