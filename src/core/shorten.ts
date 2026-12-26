/** 題の文字数の上限。`spec/usdm/10_title.yaml` の `max_length` と同じ値にする */
export const MAX_LENGTH = 20;

// @trace SPEC-TITLE-001 SPEC-TITLE-002
/** 長い題を、上限の文字数に収める。絵文字の途中では切らない。 */
export function shorten(title: string): string {
  const letters = [...title.trim()];
  if (letters.length <= MAX_LENGTH) return letters.join('');
  return `${letters.slice(0, MAX_LENGTH - 1).join('')}…`;
}
