// Compatibility boundary for the v1 prototype. Direct browser writes to the
// legacy GitHub repository are disabled. Existing data has not been deleted.
export interface StoredFile { content: string; sha: string }
const TOKEN_KEY = 'playground-github-token';
const unavailable = () => new Error('Legacy GitHub storage is disabled. Playground project storage is not connected yet.');
export class GitHubStorage {
  getToken(): null { return null; }
  setToken(_token: string): void { this.clearToken(); }
  clearToken(): void { localStorage.removeItem(TOKEN_KEY); }
  isConfigured(): boolean { return false; }
  async testConnection(): Promise<string | null> { return unavailable().message; }
  async getFile(_path: string): Promise<StoredFile | null> { throw unavailable(); }
  async listDir(_path: string): Promise<{name:string; path:string; sha:string}[]> { throw unavailable(); }
  async putFile(_path: string, _content: string, _message: string, _sha?: string): Promise<string> { throw unavailable(); }
  async deleteFile(_path: string, _message: string, _sha?: string): Promise<void> { throw unavailable(); }
}
export const githubStorage = new GitHubStorage();
