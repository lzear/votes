import { rngGenerator } from './rng-generator'

describe(rngGenerator, () => {
  // Seeded results depend on these draws: changing them breaks users' results.
  it.each([
    ['my-seed', [0.011781861772760749, 0.5322507491800934, 0.3165395767427981]],
    ['', [0.9757088038604707, 0.6221915907226503, 0.6578594758175313]],
    ['😀', [0.7135966140776873, 0.4752214231994003, 0.4567996847908944]],
  ])('keeps the draws of the seed "%s"', (seed, draws) => {
    const rng = rngGenerator(seed)
    expect([rng(), rng(), rng()]).toStrictEqual(draws)
  })
})
