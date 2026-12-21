export const MONGO_SCHEME = /^mongodb(\+srv)?:\/\//;

/** Safe to print: hides credentials and truncates, so passwords never reach logs. */
export const redactMongoUri = (value = "") =>
  String(value).slice(0, 60).replace(/\/\/[^@/\s"]*@/g, "//***@") + (String(value).length > 60 ? "…" : "");

/** Drops one pair of wrapping quotes, which some editors/hosts leave in the value. */
export const stripWrappingQuotes = (value) => value.replace(/^(['"])(.*)\1$/, "$2");
