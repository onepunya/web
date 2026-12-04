export type GitHubRepo = {
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  stargazers_count: number;
  forks_count: number;
  language: string | null;
  default_branch: string;
  updated_at: string;
  topics?: string[];
  fork: boolean;
  archived?: boolean;
};

const api = 'https://api.github.com';
const headers: Record<string, string> = {
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28',
};
const token = import.meta.env.GITHUB_TOKEN;
if (token) headers.Authorization = `Bearer ${token}`;

async function github<T>(path: string): Promise<T | null> {
  try {
    const response = await fetch(`${api}${path}`, { headers });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export async function getRepositories(username: string): Promise<GitHubRepo[]> {
  const repos = await github<GitHubRepo[]>(
    `/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=100&type=owner`,
  );
  return (repos ?? [])
    .filter((repo) => !repo.fork && !repo.archived)
    .sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at))
    .slice(0, 30);
}

export async function getRepository(username: string, repo: string) {
  return github<GitHubRepo>(`/repos/${encodeURIComponent(username)}/${encodeURIComponent(repo)}`);
}

export async function getReadme(username: string, repo: string, branch = 'main'): Promise<string | null> {
  const safeUser = encodeURIComponent(username);
  const safeRepo = encodeURIComponent(repo);
  const safeBranch = encodeURIComponent(branch);
  for (const filename of ['README.md', 'readme.md']) {
    try {
      const response = await fetch(
        `https://raw.githubusercontent.com/${safeUser}/${safeRepo}/${safeBranch}/${filename}`,
      );
      if (response.ok) return await response.text();
    } catch {}
  }
  return null;
}

export async function getLanguages(username: string, repo: string): Promise<Record<string, number>> {
  return (await github<Record<string, number>>(
    `/repos/${encodeURIComponent(username)}/${encodeURIComponent(repo)}/languages`,
  )) ?? {};
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value));
}

export type GitHubTreeItem = { path: string; type: 'blob' | 'tree'; size?: number; sha: string };

export async function getRepositoryTree(username: string, repo: string, branch = 'main'): Promise<GitHubTreeItem[]> {
  const result = await github<{ tree?: GitHubTreeItem[] }>(
    `/repos/${encodeURIComponent(username)}/${encodeURIComponent(repo)}/git/trees/${encodeURIComponent(branch)}?recursive=1`,
  );
  return (result?.tree ?? []).filter((item) => item.type === 'blob').slice(0, 160);
}
