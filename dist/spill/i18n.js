import messages from "./messages.js";

// Substitutions can contain player names. Keep them out of HTML markup.
export function t(key, ...values) {
  const message = messages[key];
  return values.length ? message.replace(/\{(\d+)\}/g, (_, index) => values[index]) : message;
}
