export const PLAN_LIMITS = {
  free: 40,
  plus: 150,
} as const

export const CREDIT_COSTS = {
  chat: 1,
  pdf: 2,
  image: 2,
  revision: 3,
  quiz: 3,
  flashcards: 2,
  pdf_large: 5,
} as const

export type Plan = keyof typeof PLAN_LIMITS
export type CreditAction = keyof typeof CREDIT_COSTS

export function getPlanLimit(plan: string): number {
  return PLAN_LIMITS[plan as Plan] ?? PLAN_LIMITS.free
}
