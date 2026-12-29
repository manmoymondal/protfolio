import { useEffect, useMemo, useRef, useState } from "react";
import raw from "../data/contributions.json";
import { GITHUB_USER } from "../data/projects";
import { liveSyncInfo, useGithubContributions } from "../hooks/useGithub";

const PROFILE_URL = `https://github.com/${GITHUB_USER}`;

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const pad = (n) => String(n).padStart(2, "0");

function formatDay(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}

/** Group the flat [date, count, level] list into Sunday-first week columns. */
function buildWeeks(days) {
  const weeks = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }
  return weeks;
}

/** One label per month, anchored to the week containing the 1st of that month. */
function buildMonthLabels(weeks) {
  const labels = [];
  weeks.forEach((week, weekIndex) => {
    week.forEach(([date]) => {
      if (date.endsWith("-01")) {
        const month = Number(date.slice(5, 7)) - 1;
        labels.push({ label: MONTHS[month], week: weekIndex });
      }
    });
  });
  return labels;
}

function computeStats(days) {
  let activeDays = 0;
  let best = null;
  let longest = 0;
  let current = 0;
  let running = 0;

  days.forEach(([date, count]) => {
    if (count > 0) {
      activeDays += 1;
      running += 1;
      if (running > longest) longest = running;
    } else {
      running = 0;
    }
    if (!best || count > best.count) best = { date, count };
  });

  for (let i = days.length - 1; i >= 0; i -= 1) {
    if (days[i][1] > 0) current += 1;
    else break;
  }

  return { activeDays, best, longest, current };
}

export default function Activity() {
  const [hovered, setHovered] = useState(null);
  const scrollRef = useRef(null);
  const { contributions, syncedAt, status } = useGithubContributions();

  // On narrow screens the grid scrolls horizontally — open on the most recent weeks.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, []);

  const days = contributions?.days ?? raw.days;
  const total = contributions?.total ?? raw.total;
  const sync = liveSyncInfo(status, syncedAt);
  const weeks = useMemo(() => buildWeeks(days), [days]);
  const months = useMemo(() => buildMonthLabels(weeks), [weeks]);
  const stats = useMemo(() => computeStats(days), [days]);
  const today = days[days.length - 1][0];
  const rangeStart = days[0][0];
  const rangeEnd = days[days.length - 1][0];

  const readout = hovered
    ? `${hovered.count === 0 ? "No contributions" : `${hovered.count} contribution${hovered.count === 1 ? "" : "s"}`} — ${formatDay(hovered.date)}`
    : `${total} contributions — ${formatDay(rangeStart)} to ${formatDay(rangeEnd)}`;

  return (
    <section id="activity" className="section" data-section="activity">
      <div className="editorial-section-head" data-reveal>
        <h2 className="editorial-section-title">GitHub Activity</h2>
      </div>

      <div className="activity-wrap">
        <div className="activity-intro" data-reveal>
          <h3 className="activity-heading">Proof of progress</h3>
          <p className="activity-lead">
            Consistency over bursts — a year of commits, pushes, and pull
            requests, plotted one day at a time.
          </p>

          <dl className="activity-stats">
            <div className="activity-stat">
              <dt className="label">Contributions</dt>
              <dd className="astat-val">{total}</dd>
            </div>
            <div className="activity-stat">
              <dt className="label">Active days</dt>
              <dd className="astat-val">{stats.activeDays}</dd>
            </div>
            <div className="activity-stat">
              <dt className="label">Longest streak</dt>
              <dd className="astat-val">
                {stats.longest}
                <span className="astat-unit">days</span>
              </dd>
            </div>
            <div className="activity-stat">
              <dt className="label">Best day</dt>
              <dd className="astat-val">
                {stats.best ? stats.best.count : 0}
                <span className="astat-unit">
                  {stats.best ? formatDay(stats.best.date) : ""}
                </span>
              </dd>
            </div>
          </dl>
        </div>

        <div
          className="heatmap-panel"
          data-reveal
          style={{ "--reveal-delay": "80ms" }}
        >
          <div className="heatmap-head">
            <span className="heatmap-readout" aria-live="polite">
              {readout}
            </span>
            <span className="heatmap-legend" aria-hidden="true">
              Less
              <span className="hm-swatch hm-l0" />
              <span className="hm-swatch hm-l1" />
              <span className="hm-swatch hm-l2" />
              <span className="hm-swatch hm-l3" />
              <span className="hm-swatch hm-l4" />
              More
            </span>
          </div>

          <div className="heatmap-scroll" ref={scrollRef}>
            <div className="heatmap-inner">
              <div className="heatmap-months" aria-hidden="true">
                {months.map((m) => (
                  <span
                    key={`${m.label}-${m.week}`}
                    style={{ gridColumn: m.week + 1 }}
                  >
                    {m.label}
                  </span>
                ))}
              </div>

              <div className="heatmap-body">
                <div className="heatmap-days" aria-hidden="true">
                  <span>Mon</span>
                  <span>Wed</span>
                  <span>Fri</span>
                </div>

                <div
                  className="heatmap-weeks"
                  role="img"
                  aria-label={`GitHub contribution heatmap: ${total} contributions across ${stats.activeDays} active days in the last 12 months`}
                  onMouseLeave={() => setHovered(null)}
                >
                  {weeks.map((week) =>
                    week.map(([date, count, level]) => (
                      <span
                        key={date}
                        className={`hm-cell hm-l${level}${date === today ? " is-today" : ""}`}
                        title={`${count} contribution${count === 1 ? "" : "s"} on ${formatDay(date)}`}
                        onMouseEnter={() => setHovered({ date, count })}
                      />
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="heatmap-foot">
            <span className="heatmap-foot-left">
              <span
                className="live-tag"
                data-state={sync.state}
                title="Contributions refresh live from GitHub"
              >
                <span className="live-dot" aria-hidden="true" />
                {sync.label}
              </span>
              <span className="label">
                Current streak — {pad(stats.current)}{" "}
                {stats.current === 1 ? "day" : "days"}
              </span>
            </span>
            <a
              className="heatmap-link"
              href={PROFILE_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              View GitHub profile ↗
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
