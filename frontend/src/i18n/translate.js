import ar, { patterns } from "./ar";

const fill = (text, vars) =>
  vars ? text.replace(/\{(\w+)\}/g, (all, key) => vars[key] ?? all) : text;

// English is the key. Anything without a translation is shown as it is,
// which also covers names typed by people.
export function translate(lang, text, vars) {
  if (lang !== "ar" || typeof text !== "string") return fill(text ?? "", vars);
  if (Object.hasOwn(ar, text)) return fill(ar[text], vars);
  // sentences built by the server (notifications)
  for (const [pattern, build] of patterns) {
    const match = text.match(pattern);
    if (match) return build(match, (word) => ar[word] ?? word);
  }
  return fill(text, vars);
}
