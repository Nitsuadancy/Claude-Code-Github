/**
 * Keeps a count like "(6)" on the same line as the word before it, so a large
 * dish name never leaves it alone: "Overnight Cinnamon / Rolls (6)".
 */
export function dishTitle(name: string): string {
  return name.replace(/\s+(\([^()]{1,8}\))$/, '\u00A0$1');
}
