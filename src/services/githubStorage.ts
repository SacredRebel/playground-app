// GitHub-as-database storage service.
// Writes app data to the data/ folder of this same repository via the
// GitHub Contents API, authenticated with a fine-grained PAT that the
// user pastes into Settings -> Connections (stored in localStorage only).

const OWNER = 'SacredRebel';
const REPO = 'playground-cosmos-view';
const BRANCH = 'main';
const TOKEN_KEY = 'playground-github-token';

export interface StoredFile {
  content: string;
  sha: string;
}

function b64encode(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin);
}

function b64decode(b64: string): string {
  const bin = atob(b64.replace(/\n/g, ''));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export class GitHubStorage {
  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  setToken(token: string) {
    localStorage.setItem(TOKEN_KEY, token.trim());
  }

  clearToken() {
    localStorage.removeItem(TOKEN_KEY);
  }

  isConfigured(): boolean {
    return !!this.getToken();
  }

  private headers() {
    return {
      Authorization: `Bearer ${this.getToken()}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    };
  }

  private url(path: string) {
    return `https://api.github.com/repos/${OWNER}/${REPO}/contents/${path}`;
  }

  /** Verify the token can see the repo. Returns an error message or null. */
  async testConnection(): Promise<string | null> {
    if (!this.isConfigured()) return 'No token set';
    const res = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}`, { headers: this.headers() });
    if (res.status === 401) return 'Token invalid or expired';
    if (res.status === 403 || res.status === 404) return 'Token cannot access the repository (check fine-grained repo access + Contents permission)';
    if (!res.ok) return `GitHub error ${res.status}`;
    return null;
  }

  async getFile(path: string): Promise<StoredFile | null> {
    const res = await fetch(`${this.url(path)}?ref=${BRANCH}`, { headers: this.headers() });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`GitHub read failed (${res.status})`);
    const data = await res.json();
    return { content: b64decode(data.content), sha: data.sha };
  }

  async listDir(path: string): Promise<{ name: string; path: string; sha: string }[]> {
    const res = await fetch(`${this.url(path)}?ref=${BRANCH}`, { headers: this.headers() });
    if (res.status === 404) return [];
    if (!res.ok) throw new Error(`GitHub list failed (${res.status})`);
    const data = await res.json();
    return (Array.isArray(data) ? data : []).map((f: any) => ({ name: f.name, path: f.path, sha: f.sha }));
  }

  async putFile(path: string, content: string, message: string, sha?: string): Promise<string> {
    const body: any = { message, content: b64encode(content), branch: BRANCH };
    if (sha) body.sha = sha;
    let res = await fetch(this.url(path), { method: 'PUT', headers: this.headers(), body: JSON.stringify(body) });
    if (res.status === 409 || res.status === 422) {
      // SHA out of date -> refetch and retry once
      const current = await this.getFile(path);
      if (current) body.sha = current.sha; else delete body.sha;
      res = await fetch(this.url(path), { method: 'PUT', headers: this.headers(), body: JSON.stringify(body) });
    }
    if (!res.ok) throw new Error(`GitHub write failed (${res.status})`);
    const data = await res.json();
    return data.content.sha as string;
  }

  async deleteFile(path: string, message: string, sha?: string): Promise<void> {
    let fileSha = sha;
    if (!fileSha) {
      const current = await this.getFile(path);
      if (!current) return; // already gone
      fileSha = current.sha;
    }
    const res = await fetch(this.url(path), {
      method: 'DELETE',
      headers: this.headers(),
      body: JSON.stringify({ message, sha: fileSha, branch: BRANCH }),
    });
    if (!res.ok && res.status !== 404) throw new Error(`GitHub delete failed (${res.status})`);
  }
}

export const githubStorage = new GitHubStorage();
