/** A citizen may vote from their 18th birthday onwards. */
export function canVote(age: number): boolean {
  return age >= 18;
}
