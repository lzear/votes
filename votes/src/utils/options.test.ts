import {
  Borda,
  Election,
  MajorityJudgment,
  Minimax,
  RankedPairs,
  Schulze,
  SupplementaryVote,
  TidemanAlternative,
} from '..'

const profile = {
  candidates: ['a', 'b'],
  ballots: [{ ranking: [['a'], ['b']] }],
}
// What JavaScript callers can pass, and TypeScript refuses.
const wrong = 'WINNING_VOTES' as never

describe('options that do not exist', () => {
  it.each([
    ['Minimax', () => new Minimax({ ...profile, strength: wrong })],
    ['RankedPairs', () => new RankedPairs({ ...profile, strength: wrong })],
    ['Schulze', () => new Schulze({ ...profile, strength: wrong })],
    [
      'TidemanAlternative',
      () => new TidemanAlternative({ ...profile, topSet: wrong }),
    ],
    [
      'Election',
      () =>
        new Election({ ...profile, methods: [Borda.with({ mode: wrong })] }),
    ],
  ])('%s throws', (_name, build) => {
    expect(build).toThrow(RangeError)
  })

  it('names the option, its values and what it got', () => {
    expect(() => new Minimax({ ...profile, strength: wrong })).toThrow(
      'strength should be one of margins, winning-votes, pairwise-opposition, not WINNING_VOTES',
    )
  })

  it.each([0, -1, 1.5, NaN])('refuses %d as a count', (n) => {
    expect(() => new SupplementaryVote({ ...profile, preferences: n })).toThrow(
      `preferences should be a positive integer, not ${n}`,
    )
    expect(() => new MajorityJudgment({ ...profile, grades: n })).toThrow(
      `grades should be a positive integer, not ${n}`,
    )
  })

  it('takes every value there is', () => {
    const { candidates } = profile
    for (const strength of ['margins', 'winning-votes'] as const) {
      expect(new RankedPairs({ ...profile, strength }).strength).toBe(strength)
      expect(new Schulze({ ...profile, strength }).strength).toBe(strength)
      expect(new Minimax({ ...profile, strength }).strength).toBe(strength)
    }
    const opposition = 'pairwise-opposition'
    expect(new Minimax({ ...profile, strength: opposition }).strength).toBe(
      opposition,
    )
    for (const topSet of ['smith', 'schwartz'] as const)
      expect(new TidemanAlternative({ ...profile, topSet }).topSet).toBe(topSet)
    for (const mode of ['restricted', 'full', 'recursive'] as const)
      expect(
        new Election({ ...profile, methods: [Borda.with({ mode })] }).ranking(),
      ).toEqual(candidates.map((c) => [c]))
  })
})
