import { closeTo, matrixString } from '../../test/test-utils'
import { rngGenerator } from '../../utils'
import { RandomizedCondorcet } from '.'

const example1 = [
  [0, -2, 8],
  [2, 0, -4],
  [-8, 4, 0],
]

const example2 = [
  [0, -4, -4, -4, -4],
  [4, 0, -2, 8, 6],
  [4, 2, 0, -4, 2],
  [4, -8, 4, 0, 6],
  [4, -6, -2, -6, 0],
]

const example3 = [
  [0, -5, 7, 15, -1],
  [5, 0, -13, 21, -9],
  [-7, 13, 0, -11, 3],
  [-15, -21, 11, 0, -22],
  [1, 9, -3, 22, 0],
]

const exampleThirdsAndNinths = [
  [0, 1, 1, 1, -1],
  [-1, 0, 1, -1, 1],
  [-1, -1, 0, 1, 1],
  [-1, 1, -1, 0, 1],
  [1, -1, -1, -1, 0],
]

const candidates = ['a', 'b', 'c', 'd', 'e']

describe('randomized condorcet', () => {
  it('works with "simple" example', () => {
    const election = new RandomizedCondorcet({
      array: example1,
      candidates: ['a', 'b', 'c'],
      rng: rngGenerator('1f8y'),
    })
    expect(election.probabilities()).toEqual({
      a: closeTo(1 / 3, 6),
      b: closeTo(1 / 3, 6),
      c: closeTo(1 / 3, 6),
    })
    expect(election.ranking()).toStrictEqual([['a'], ['c'], ['b']])
  })
  it('works with "complexer" example', () => {
    const election = new RandomizedCondorcet({
      array: example2,
      candidates,
      rng: rngGenerator('1f8y'),
    })
    expect(election.probabilities()).toEqual({
      a: 0,
      b: closeTo(1 / 3, 6),
      c: closeTo(1 / 3, 6),
      d: closeTo(1 / 3, 6),
      e: 0,
    })
    expect(election.ranking()).toStrictEqual([
      ['b'],
      ['d'],
      ['c'],
      ['a'],
      ['e'],
    ])
  })
  it('works with "example3" example', () => {
    const election = new RandomizedCondorcet({
      array: example3,
      candidates: ['a', 'b', 'c', 'd', 'e'],
      rng: rngGenerator('1f8y'),
    })
    expect(election.probabilities()).toEqual({
      a: closeTo(1 / 3, 6),
      b: 0,
      c: closeTo(1 / 3, 6),
      d: 0,
      e: closeTo(1 / 3, 6),
    })
    expect(election.ranking()).toStrictEqual([
      ['a'],
      ['e'],
      ['c'],
      ['b'],
      ['d'],
    ])
  })
  it('works with "thirds and ninths" example', () => {
    const election = new RandomizedCondorcet({
      array: exampleThirdsAndNinths,
      candidates,
      rng: rngGenerator('1f8y'),
    })
    expect(election.probabilities()).toEqual({
      a: closeTo(1 / 3, 6),
      b: closeTo(1 / 9, 6),
      c: closeTo(1 / 9, 6),
      d: closeTo(1 / 9, 6),
      e: closeTo(1 / 3, 6),
    })
    expect(election.ranking()).toStrictEqual([
      ['a'],
      ['e'],
      ['d'],
      ['c'],
      ['b'],
    ])
  })
})

describe('a shared rng', () => {
  // More draws would change every result drawn from the same rng after this.
  it('gives one draw to each place but the last', () => {
    const rng = vi.fn(() => 0.5)
    new RandomizedCondorcet({
      array: example1,
      candidates: ['a', 'b', 'c'],
      rng,
    }).ranking()
    expect(rng).toHaveBeenCalledTimes(2)
  })
})

describe('pivot', () => {
  it('matrixString', () => {
    expect(matrixString(example1)).toEqual(`
     0     -2      8
     2      0     -4
    -8      4      0`)
  })
})
