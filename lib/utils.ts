import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Parse a date string as local time (not UTC).
 * Prevents the off-by-one bug where "2026-01-15" becomes Jan 14 in timezones behind UTC.
 */
export function parseLocalDate(date: string | Date): Date {
  if (date instanceof Date) return date
  if (typeof date === 'string') {
    // Strip time portion from ISO datetime strings (e.g. "2026-12-25T00:00:00+00:00")
    // so the date is always interpreted in local time, not UTC.
    const datePart = date.split('T')[0]
    if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
      const [y, m, d] = datePart.split('-').map(Number)
      return new Date(y, m - 1, d)
    }
  }
  return new Date(date)
}

export function formatDate(date: string | Date) {
  return parseLocalDate(date).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric'
  })
}

/**
 * Format a UTC timestamp (like created_at from Supabase) in the user's local timezone.
 * Unlike formatDate/parseLocalDate which are for pure date strings (YYYY-MM-DD),
 * this correctly converts UTC timestamps to the user's local date.
 */
export function formatTimestamp(timestamp: string | Date) {
  return new Date(timestamp).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric'
  })
}

export function daysUntil(date: string | Date) {
  const now = new Date()
  now.setHours(0, 0, 0, 0)
  const target = parseLocalDate(date)
  target.setHours(0, 0, 0, 0)
  const diff = target.getTime() - now.getTime()
  return Math.ceil(diff / (1000 * 60 * 60 * 24))
}

/**
 * Wrap bare LaTeX commands (outside of existing $ or $$ delimiters) in math delimiters
 * so KaTeX can render them. Handles \frac{}{}, \boxed{}, \sqrt{}, etc.
 *
 * Also escapes currency dollar signs ($5, $1,000, etc.) so remark-math does not
 * treat them as inline-math delimiters.
 *
 * Key insight: currency escaping MUST happen before we split by $...$ delimiters,
 * otherwise "$45 and $30" gets matched as inline math ($...$) before we can escape it.
 * We first escape currency $ in regions outside protected blocks ($$, \[, \(, ```)
 * and then split the result to handle bare LaTeX commands.
 */
export function preprocessLatex(text: string): string {
  // Step 0: Convert all standalone --- to *** (prevents setext heading parsing)
  // --- can become <h2> if preceded by text without a blank line; *** is always <hr>
  text = text.replace(/([^\n])\n[ \t]*---[ \t]*(\n|$)/g, '$1\n\n***\n')
  text = text.replace(/^[ \t]*---[ \t]*$/gm, '***')

  // Step 0b: Protect Python exponentiation ** from being parsed as bold
  // e.g. b**2 → b\*\*2 (outside of code blocks and math)
  text = protectExponentiation(text)

  // Step 1: Convert \(...\) → $...$ and \[...\] → $$...$$ (remark-math v6 doesn't support them)
  text = text.replace(/\\\(([\s\S]*?)\\\)/g, (_, inner) => `$${inner}$`)
  text = text.replace(/\\\[([\s\S]*?)\\\]/g, (_, inner) => `\n$$${inner}$$\n`)

  // Step 2: Escape currency dollar signs BEFORE delimiter splitting.
  const currencyEscaped = escapeCurrencyOutsideProtected(text)

  // Step 3: Now split by math delimiters and fix bare LaTeX in the gaps
  const parts: string[] = []
  // Match regions that must stay untouched:
  //   $$...$$  |  $...$  |  ```...```  |  `...`
  const delimRegex = /(\$\$[\s\S]*?\$\$|\$[^$\n]+?\$|```[\s\S]*?```|`[^`]+?`)/g
  let lastIndex = 0
  let match
  while ((match = delimRegex.exec(currencyEscaped)) !== null) {
    if (match.index > lastIndex) {
      parts.push(fixBareLatex(currencyEscaped.slice(lastIndex, match.index)))
    }
    parts.push(match[0])
    lastIndex = match.index + match[0].length
  }
  if (lastIndex < currencyEscaped.length) {
    parts.push(fixBareLatex(currencyEscaped.slice(lastIndex)))
  }
  let result = parts.join('')

  // Step 4: Promote complex inline math to display mode
  // If $...$ contains \frac, \int, \sum, \begin, etc., it should be display math
  result = result.replace(/(?<!\$)\$([^$\n]+?)\$(?!\$)/g, (match, inner) => {
    if (/\\(frac|int|iint|iiint|oint|sum|prod|begin|lim\b)/.test(inner)) {
      return `\n\n$$${inner}$$\n\n`
    }
    return match
  })

  return result
}

/**
 * Protect ** used as Python exponentiation (e.g. b**2, x**3) from markdown bold parsing.
 * Only escapes ** that is between a word char and a digit (exponentiation pattern),
 * and only outside of code blocks.
 */
function protectExponentiation(text: string): string {
  const parts: string[] = []
  const codeRegex = /(```[\s\S]*?```|`[^`]+?`)/g
  let lastIndex = 0
  let match
  while ((match = codeRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index).replace(/(\w)\*\*(\d)/g, '$1\\*\\*$2'))
    }
    parts.push(match[0])
    lastIndex = match.index + match[0].length
  }
  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex).replace(/(\w)\*\*(\d)/g, '$1\\*\\*$2'))
  }
  return parts.join('')
}

/**
 * Escape currency $ signs while protecting regions that should never be touched:
 *   $$...$$, \[...\], \(...\), ```...```, `...`
 *
 * Intentionally does NOT protect $...$ — that's what we're trying to prevent
 * remark-math from mis-parsing when the $ is actually a currency sign.
 */
function escapeCurrencyOutsideProtected(text: string): string {
  const parts: string[] = []
  // Protect display math and code blocks — but NOT $...$
  // Note: \(...\) and \[...\] already converted to $...$ / $$...$$ in earlier step
  const protectedRegex = /(\$\$[\s\S]*?\$\$|```[\s\S]*?```|`[^`]+?`)/g
  let lastIndex = 0
  let match
  while ((match = protectedRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(escapeCurrencyDollars(text.slice(lastIndex, match.index)))
    }
    parts.push(match[0]) // keep protected region as-is
    lastIndex = match.index + match[0].length
  }
  if (lastIndex < text.length) {
    parts.push(escapeCurrencyDollars(text.slice(lastIndex)))
  }
  return parts.join('')
}

/**
 * Escape dollar signs that look like currency so remark-math ignores them.
 * Matches $ followed by a digit (e.g. $5, $100, $1,000.50) and replaces the
 * leading $ with the unicode character ＄ (fullwidth dollar sign) which renders
 * identically but is not a LaTeX delimiter.
 *
 * We intentionally avoid a backslash escape (\\$) because remark-math still
 * picks that up in some configurations; a character substitution is more robust.
 */
function escapeCurrencyDollars(text: string): string {
  // Match a $ that looks like currency, NOT like a LaTeX math delimiter.
  // Currency pattern: $ followed by digits (with optional commas/decimals/spaces),
  // where the number ends at a word boundary — NOT followed by a letter, backslash,
  // or math operator that would indicate a LaTeX expression.
  //
  // Examples ESCAPED:  $5, $45, $30.00, $1,200, "$45 and $30", $500 million
  // Examples KEPT:     $$, \$, $x$, $5x + 3$ (math), $\frac{1}{2}$
  //
  // The regex matches $ followed by a digit-led number token that is NOT immediately
  // followed by a letter or backslash (which would indicate math content).
  return text.replace(
    /(?<!\$)(?<!\\)\$(?=\d[\d,.]*(?:[^a-zA-Z\\$\d,.]|$))/g,
    '\uFF04'   // ＄ fullwidth dollar sign
  )
}

function fixBareLatex(text: string): string {
  // Wrap bare \command{...} patterns in $...$
  text = text.replace(
    /(?<!\$)\\(frac|boxed|sqrt|text|overline|underline|hat|vec|bar|tilde|mathbf|mathrm|mathit|mathbb|mathcal)\{([^}]*(?:\{[^}]*\}[^}]*)*)\}(?:\{([^}]*(?:\{[^}]*\}[^}]*)*)\})?(?!\$)/g,
    (match) => `$${match}$`
  )
  // Wrap bare \begin{...}...\end{...} in $$...$$
  text = text.replace(
    /(?<!\$)\\begin\{(align|equation|gather|matrix|bmatrix|pmatrix|cases|aligned)\*?\}[\s\S]*?\\end\{\1\*?\}(?!\$)/g,
    (match) => `$$${match}$$`
  )
  return text
}

export function formatMinutes(minutes: number) {
  if (minutes < 60) return `${minutes}m`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m > 0 ? `${h}h ${m}m` : `${h}h`
}

export function urgencyFromDays(days: number): number {
  if (days <= 0) return 100
  if (days <= 1) return 95
  if (days <= 2) return 85
  if (days <= 3) return 75
  if (days <= 5) return 60
  if (days <= 7) return 45
  if (days <= 14) return 25
  return 10
}

export function calculatePriorityScore(params: {
  daysUntilDue: number
  difficulty: number  // 0-100
  importance: number  // 0-100
  currentProgress: number  // 0-100
  estimatedHours: number
}): number {
  const urgency = urgencyFromDays(params.daysUntilDue)
  const completion = 100 - params.currentProgress
  return Math.round(
    urgency * 0.35 +
    params.difficulty * 0.2 +
    params.importance * 0.3 +
    completion * 0.15
  )
}
