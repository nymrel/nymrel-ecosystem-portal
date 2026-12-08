const zonedTime = /^(\d{4})-(\d\d)-(\d\d)T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/;

export function timestamp(value) {
  if (typeof value !== "string") return NaN;
  const match = zonedTime.exec(value);
  if (!match) return NaN;
  const [, year, month, day] = match.map(Number);
  if (month < 1 || month > 12 || day < 1 || day > new Date(Date.UTC(year, month, 0)).getUTCDate()) return NaN;
  return Date.parse(value);
}

export function clockTime(asOf) {
  const value = asOf instanceof Date ? asOf.getTime() : asOf;
  if (typeof value !== "number" || !Number.isFinite(new Date(value).getTime())) {
    throw new TypeError("asOf must be a valid Date or an epoch timestamp in milliseconds");
  }
  return value;
}
