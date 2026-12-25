// Checks on options that TypeScript already refuses: JavaScript callers would
// otherwise get another option's result without a word.

/**
`value` if `allowed` lists it, else a `RangeError` naming the option.
*/
export const oneOf = <T extends string>(
  option: string,
  value: T,
  allowed: readonly T[],
): T => {
  if (allowed.includes(value)) return value
  throw new RangeError(
    `${option} should be one of ${allowed.join(', ')}, not ${value}`,
  )
}

/**
`value` if it is a positive integer, else a `RangeError` naming the option.
*/
export const positiveInteger = (option: string, value: number): number => {
  if (Number.isSafeInteger(value) && value > 0) return value
  throw new RangeError(`${option} should be a positive integer, not ${value}`)
}
