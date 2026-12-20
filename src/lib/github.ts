import { GITHUB_OWNER, GITHUB_REPO } from "./site";

export interface GitHubRepoStats {
  stars: number;
  forks: number;
  version: string;
  updatedAt: string;
}

const FALLBACK_STATS: GitHubRepoStats = {
  stars: 1,
  forks: 0,
  version: "0.6.0",
  updatedAt: "2026-12-20T00:00:00Z",
};

export async function fetchGitHubStats(): Promise<GitHubRepoStats> {
  try {
    const headers: Record<string, string> = {
      Accept: "application/vnd.github+json",
      "User-Agent": "lirci-website",
    };
    if (process.env.GITHUB_TOKEN) {
      headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    }

    const res = await fetch(
      `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}`,
      {
        headers,
        next: { revalidate: 300 },
      }
    );

    if (!res.ok) {
      return FALLBACK_STATS;
    }

    const data = (await res.json()) as {
      stargazers_count?: number;
      forks_count?: number;
    };

    return {
      stars:
        typeof data.stargazers_count === "number"
          ? data.stargazers_count
          : FALLBACK_STATS.stars,
      forks:
        typeof data.forks_count === "number"
          ? data.forks_count
          : FALLBACK_STATS.forks,
      version: FALLBACK_STATS.version,
      updatedAt: new Date().toISOString(),
    };
  } catch {
    return FALLBACK_STATS;
  }
}
