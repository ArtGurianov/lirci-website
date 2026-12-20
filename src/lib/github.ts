import { GITHUB_OWNER, GITHUB_REPO, LIRCI_VERSION } from "./site";

export interface GitHubRepoStats {
  stars: number | null;
  forks: number | null;
  version: string;
  updatedAt: string | null;
}

const UNAVAILABLE_STATS: GitHubRepoStats = {
  stars: null,
  forks: null,
  version: LIRCI_VERSION,
  updatedAt: null,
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
      return UNAVAILABLE_STATS;
    }

    const data = (await res.json()) as {
      stargazers_count?: number;
      forks_count?: number;
    };

    return {
      stars:
        typeof data.stargazers_count === "number"
          ? data.stargazers_count
          : null,
      forks:
        typeof data.forks_count === "number" ? data.forks_count : null,
      version: LIRCI_VERSION,
      updatedAt: new Date().toISOString(),
    };
  } catch {
    return UNAVAILABLE_STATS;
  }
}
