/** Usage buckets are UTC calendar days, formatted YYYY-MM-DD. */
export const todayUTC = () => new Date().toISOString().slice(0, 10);
