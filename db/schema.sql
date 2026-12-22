-- The visit tables. Run once on the production database; every statement is safe to run again.
-- (answers and checks were made earlier and aren't listed here.)

-- One row per visit, kept for a few days at most: see fold.js.
CREATE TABLE IF NOT EXISTS visits (
  visit TEXT PRIMARY KEY, -- random, made when the page opens and never stored on the device
  day TEXT NOT NULL,
  came_from TEXT,
  first TEXT NOT NULL,
  screen TEXT NOT NULL,
  step TEXT,
  games TEXT NOT NULL, -- finished in this visit, separated by spaces
  answers INTEGER NOT NULL, -- choices made in games and practice, including the first one in each game
  seconds INTEGER NOT NULL
);

-- What is kept: how many visits, by day.
CREATE TABLE IF NOT EXISTS visit_totals (
  day TEXT NOT NULL,
  what TEXT NOT NULL,
  name TEXT NOT NULL,
  n INTEGER NOT NULL,
  PRIMARY KEY (day, what, name)
);

-- Turns visits into those totals. The names are shown as they are on the results page.
CREATE VIEW IF NOT EXISTS visit_counts AS
SELECT day, 'reach' AS what,
  CASE
    WHEN games <> '' THEN
      CASE length(games) - length(replace(games, ' ', '')) + 1
        WHEN 1 THEN 'Finished 1 game'
        WHEN 2 THEN 'Finished 2 to 4 games'
        WHEN 3 THEN 'Finished 2 to 4 games'
        WHEN 4 THEN 'Finished 2 to 4 games'
        ELSE 'Finished 5 or more'
      END
    WHEN answers > 0 THEN 'Started playing, finished no game'
    ELSE 'Looked, but didn’t play'
  END AS name, COUNT(*) AS n
FROM visits GROUP BY day, name
UNION ALL
SELECT day, 'stop', screen || ' ' || step, COUNT(*)
FROM visits
WHERE step IS NOT NULL AND screen IN ('crowd', 'shop', 'dive', 'gap', 'ask', 'mix')
  AND instr(' ' || games || ' ', ' ' || screen || ' ') = 0
GROUP BY day, screen, step
UNION ALL
SELECT day, 'time',
  CASE WHEN seconds < 60 THEN 'Under 1 minute' WHEN seconds < 300 THEN '1 to 5 minutes' WHEN seconds < 900 THEN '5 to 15 minutes' ELSE 'Over 15 minutes' END AS name, COUNT(*)
FROM visits GROUP BY day, name
UNION ALL
SELECT day, 'from', coalesce(came_from, 'No tag'), COUNT(*) FROM visits GROUP BY day, came_from
UNION ALL
SELECT day, 'from-finished', coalesce(came_from, 'No tag'), COUNT(*) FROM visits WHERE games <> '' GROUP BY day, came_from;
