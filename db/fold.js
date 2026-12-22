// Turns visits from before yesterday into daily totals and deletes them, so nothing about a single visit is
// kept. Yesterday's stay for now, because a page left open overnight can still be saving. Run it as one batch.
export function foldVisits(DB) {
  const before = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  return [
    DB.prepare(
      "INSERT INTO visit_totals SELECT day, what, name, n FROM visit_counts WHERE day < ? ON CONFLICT (day, what, name) DO UPDATE SET n = n + excluded.n",
    ).bind(before),
    DB.prepare("DELETE FROM visits WHERE day < ?").bind(before),
  ];
}
