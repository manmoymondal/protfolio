import { useCallback, useEffect, useRef, useState } from "react";
import { GITHUB_USER } from "../data/projects";

const REPOS_URL = `https://api.github.com/users/${GITHUB_USER}/repos?per_page=100&sort=pushed`;
const CONTRIBUTIONS_BASE_URL = `https://github-contributions-api.jogruber.de/v4/${GITHUB_USER}`;

const REPOS_CACHE_KEY = "manmoy_portfolio_gh_repos_v1";
const CONTRIBUTIONS_CACHE_KEY = "manmoy_portfolio_gh_contributions_v2";
const DAY_MS = 24 * 60 * 60 * 1000;

const REPOS_REFRESH_MS = 5 * 60 * 1000;
const CONTRIBUTIONS_REFRESH_MS = 2 * 60 * 1000;
const MIN_FETCH_GAP_MS = 45 * 1000;

function readCache(key) {
  try {
    const stored = window.localStorage.getItem(key);
    if (!stored) return null;
    const parsed = JSON.parse(stored);
    if (!parsed || typeof parsed !== "object" || !parsed.data) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeCache(key, data) {
  try {
    window.localStorage.setItem(
      key,
      JSON.stringify({ fetchedAt: Date.now(), data })
    );
  } catch {
    // Storage can be blocked or full — live state still updates in memory.
  }
}

function normalizeRepos(list) {
  const map = {};

  for (const repo of list) {
    if (!repo || typeof repo.name !== "string") continue;

    map[repo.name.toLowerCase()] = {
      name: repo.name,
      htmlUrl: repo.html_url,
      description: repo.description || "",
      language: repo.language || null,
      stars: Number.isFinite(repo.stargazers_count) ? repo.stargazers_count : 0,
      forks: Number.isFinite(repo.forks_count) ? repo.forks_count : 0,
      openIssues: Number.isFinite(repo.open_issues_count)
        ? repo.open_issues_count
        : 0,
      createdAt: repo.created_at || null,
      pushedAt: repo.pushed_at || null,
      archived: Boolean(repo.archived),
      fork: Boolean(repo.fork),
    };
  }

  return map;
}

async function fetchRepos() {
  const response = await fetch(REPOS_URL, {
    headers: { Accept: "application/vnd.github+json" },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`GitHub repos request failed (${response.status})`);
  }

  const list = await response.json();
  if (!Array.isArray(list)) {
    throw new Error("Unexpected GitHub repos response");
  }

  return normalizeRepos(list);
}

function localIsoDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseContributions(payload) {
  if (!payload || !Array.isArray(payload.contributions)) {
    throw new Error("Unexpected contributions response");
  }

  return payload.contributions
    .filter((day) => day && typeof day.date === "string")
    .map((day) => [
      day.date,
      Math.max(0, Number(day.count) || 0),
      Math.max(0, Math.min(4, Number(day.level) || 0)),
    ])
    .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
}

async function fetchContributionYear(year) {
  const response = await fetch(`${CONTRIBUTIONS_BASE_URL}?y=${year}`, {
    headers: { Accept: "application/json" },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Contributions request failed (${response.status})`);
  }

  const days = parseContributions(await response.json());
  if (!days.length) {
    throw new Error("Contributions response was empty");
  }
  return days;
}

// Keep 53 Sunday-first week columns ending in the local current week.
function trailingYearWindow(days, todayIso) {
  const [year, month, day] = todayIso.split("-").map(Number);
  const end = Date.UTC(year, month - 1, day);
  const weekStart = end - new Date(end).getUTCDay() * DAY_MS;
  const startIso = new Date(weekStart - 52 * 7 * DAY_MS)
    .toISOString()
    .slice(0, 10);
  return days.filter(([date]) => date >= startIso && date <= todayIso);
}

async function fetchContributions() {
  const now = new Date();
  const todayIso = localIsoDate(now);
  let days = await fetchContributionYear("last");

  // GitHub's "last" window is UTC-based, so just after local midnight on
  // New Year (or whenever the feed lags) it can stop at yesterday. Pull the
  // current calendar year as well and merge through the visitor's today.
  if (days[days.length - 1][0] < todayIso) {
    try {
      const yearDays = await fetchContributionYear(String(now.getFullYear()));
      const byDate = new Map(days.map((entry) => [entry[0], entry]));
      for (const entry of yearDays) {
        if (entry[0] <= todayIso) byDate.set(entry[0], entry);
      }
      days = [...byDate.values()].sort((a, b) =>
        a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0
      );
    } catch {
      // Keep the trailing feed if the current-year request is unavailable.
    }
  }

  days = trailingYearWindow(days, todayIso);
  if (!days.length) {
    throw new Error("Contributions response was empty");
  }

  const total = days.reduce((sum, day) => sum + day[1], 0);
  return { days, total };
}

function useLiveResource(cacheKey, refreshMs, fetcher) {
  const [initial] = useState(() => readCache(cacheKey));
  const [data, setData] = useState(initial?.data ?? null);
  const [syncedAt, setSyncedAt] = useState(initial?.fetchedAt ?? null);
  const [status, setStatus] = useState(() => {
    if (!initial?.data) return "loading";
    const age = Date.now() - initial.fetchedAt;
    return age < refreshMs ? "live" : "cached";
  });

  const dataRef = useRef(initial?.data ?? null);
  const mountedRef = useRef(true);
  const inflightRef = useRef(false);
  const lastAttemptRef = useRef(initial?.fetchedAt ?? 0);

  const refresh = useCallback(async () => {
    if (inflightRef.current) return;
    if (Date.now() - lastAttemptRef.current < MIN_FETCH_GAP_MS) return;

    inflightRef.current = true;
    lastAttemptRef.current = Date.now();

    try {
      const next = await fetcher();
      writeCache(cacheKey, next);

      if (!mountedRef.current) return;

      dataRef.current = next;
      setData(next);
      setSyncedAt(Date.now());
      setStatus("live");
    } catch {
      if (!mountedRef.current) return;
      setStatus(dataRef.current ? "stale" : "error");
    } finally {
      inflightRef.current = false;
    }
  }, [cacheKey, fetcher]);

  useEffect(() => {
    mountedRef.current = true;

    const tick = () => {
      if (document.visibilityState === "visible") refresh();
    };

    // Kick off the first fetch outside the synchronous effect pass.
    const startId = window.setTimeout(tick, 0);
    const intervalId = window.setInterval(tick, refreshMs);

    document.addEventListener("visibilitychange", tick);
    window.addEventListener("focus", tick);
    window.addEventListener("online", tick);

    return () => {
      mountedRef.current = false;
      window.clearTimeout(startId);
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("focus", tick);
      window.removeEventListener("online", tick);
    };
  }, [refresh, refreshMs]);

  return { data, syncedAt, status };
}

export function useGithubRepos() {
  const { data, syncedAt, status } = useLiveResource(
    REPOS_CACHE_KEY,
    REPOS_REFRESH_MS,
    fetchRepos
  );
  return { repos: data, syncedAt, status };
}

export function useGithubContributions() {
  const { data, syncedAt, status } = useLiveResource(
    CONTRIBUTIONS_CACHE_KEY,
    CONTRIBUTIONS_REFRESH_MS,
    fetchContributions
  );
  return { contributions: data, syncedAt, status };
}

/** Small user-facing label for the live-sync indicator. */
export function liveSyncInfo(status, syncedAt) {
  const time = syncedAt
    ? new Date(syncedAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      })
    : null;

  if (status === "live") {
    return { label: time ? `Live · ${time}` : "Live", state: "live" };
  }

  if (status === "stale" || status === "error") {
    return {
      label: time ? `Offline · synced ${time}` : "Offline",
      state: "error",
    };
  }

  if (time) {
    return { label: `Synced · ${time}`, state: "idle" };
  }

  return { label: "Syncing…", state: "idle" };
}
