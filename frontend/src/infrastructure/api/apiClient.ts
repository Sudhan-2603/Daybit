import type {
  CreateTaskInput,
  DashboardStats,
  Invite,
  Place,
  Task,
  TaskStatus,
  TokenPair,
  UpdateTaskInput,
  User,
} from '../../domain/models';
import { STORAGE_KEYS } from '../../domain/constants';

const API_BASE = (import.meta.env.VITE_API_URL || '').trim() || 'https://daybit.onrender.com';

export class ApiClient {
  private accessToken: string | null = null;
  private refreshToken: string | null = null;

  constructor() {
    const rawToken = localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
    if (rawToken && (rawToken.startsWith('fb_') || rawToken.split('.').length !== 3)) {
      this.clearTokens();
    } else {
      this.accessToken = rawToken;
      this.refreshToken = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
    }
  }

  public isDesktopApp(): boolean {
    return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
  }

  public hasRemoteBackend(): boolean {
    return Boolean(import.meta.env.VITE_API_URL);
  }

  public isOfflineSession(): boolean {
    return Boolean(this.accessToken && this.accessToken.startsWith('local.'));
  }

  private createLocalSession(email: string, idPrefix = 'local'): TokenPair {
    const cleanEmail = email.trim().toLowerCase();
    const user: User = {
      id: `${idPrefix}_${btoa(cleanEmail).replace(/[^a-zA-Z0-9]/g, '').slice(0, 16)}`,
      email: cleanEmail,
      created_at: new Date().toISOString(),
    };
    const token = `local.${btoa(user.id)}.session`;
    return {
      access_token: token,
      refresh_token: token,
      user,
    };
  }

  private isNetworkOrServerDownError(err: unknown): boolean {
    if (!(err instanceof Error)) return true;
    const msg = err.message.toLowerCase();
    return (
      err.name === 'AbortError' ||
      msg.includes('failed to fetch') ||
      msg.includes('networkerror') ||
      msg.includes('network request failed') ||
      msg.includes('load failed') ||
      msg.includes('http error 502') ||
      msg.includes('http error 503') ||
      msg.includes('http error 504')
    );
  }

  public setTokens(tokensOrAccess: TokenPair | string, refresh?: string) {
    if (typeof tokensOrAccess === 'string') {
      this.accessToken = tokensOrAccess;
      this.refreshToken = refresh || null;
      localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, tokensOrAccess);
      if (refresh) localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, refresh);
    } else {
      this.accessToken = tokensOrAccess.access_token;
      this.refreshToken = tokensOrAccess.refresh_token;
      localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, tokensOrAccess.access_token);
      localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, tokensOrAccess.refresh_token);
      if (tokensOrAccess.user) {
        localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(tokensOrAccess.user));
      }
    }
    localStorage.removeItem(STORAGE_KEYS.IS_OFFLINE);
  }

  public clearTokens() {
    this.accessToken = null;
    this.refreshToken = null;
    localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
    localStorage.removeItem('daybit_is_offline');
    localStorage.removeItem('daybit_offline_tasks');
  }

  public logout() {
    this.clearTokens();
  }

  public getToken(): string | null {
    if (this.accessToken && (this.accessToken.startsWith('fb_') || this.accessToken.split('.').length !== 3)) {
      this.clearTokens();
      return null;
    }
    return this.accessToken;
  }

  public getAccessToken(): string | null {
    return this.getToken();
  }

  public getUser(): User | null {
    const raw = localStorage.getItem(STORAGE_KEYS.USER);
    if (!raw) return null;
    try {
      const u = JSON.parse(raw);
      if (!u || u.id === 'offline_user' || u.email?.includes('offline')) {
        return null;
      }
      return u;
    } catch {
      return null;
    }
  }

  public setUser(user: User) {
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
  }

  async checkEmail(email: string): Promise<{ exists: boolean } | null> {
    try {
      return await this.request<{ exists: boolean }>('/auth/check-email', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
    } catch {
      return null;
    }
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const headers = new Headers(options.headers || {});
    headers.set('Content-Type', 'application/json');

    if (this.accessToken) {
      headers.set('Authorization', `Bearer ${this.accessToken}`);
    }

    const controller = new AbortController();
    // A sleeping backend may take longer than an ordinary API call to start.
    const timeoutMs = endpoint === '/auth/firebase'
      ? 75000
      : endpoint.startsWith('/auth/') ? 8000 : 15000;
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    try {
      let res = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers,
        signal: controller.signal,
      });

      if (res.status === 401 && this.refreshToken && !endpoint.startsWith('/auth/')) {
        const refreshed = await this.tryRefresh();
        if (refreshed) {
          headers.set('Authorization', `Bearer ${this.accessToken}`);
          res = await fetch(`${API_BASE}${endpoint}`, {
            ...options,
            headers,
          });
        }
      }

      if (!res.ok) {
        let errorMsg = `HTTP Error ${res.status}`;
        try {
          const errorJson = await res.json();
          if (errorJson.error) errorMsg = errorJson.error;
        } catch {}
        throw new Error(errorMsg);
      }

      return await res.json();
    } finally {
      clearTimeout(timeout);
    }
  }

  private async tryRefresh(): Promise<boolean> {
    if (!this.refreshToken) return false;
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: this.refreshToken }),
      });
      if (res.ok) {
        const data: TokenPair = await res.json();
        this.setTokens(data);
        return true;
      }
    } catch {}
    return false;
  }

  async register(email: string, password: string, phone_number?: string): Promise<TokenPair> {
    try {
      const data = await this.request<TokenPair>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email, password, phone_number }),
      });
      this.setTokens(data);
      return data;
    } catch (err) {
      if (this.isNetworkOrServerDownError(err)) {
        const localData = this.createLocalSession(email);
        this.setTokens(localData);
        return localData;
      }
      throw err;
    }
  }

  async login(email: string, password: string): Promise<TokenPair> {
    try {
      const data = await this.request<TokenPair>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      this.setTokens(data);
      return data;
    } catch (err) {
      if (this.isNetworkOrServerDownError(err)) {
        const localData = this.createLocalSession(email);
        this.setTokens(localData);
        return localData;
      }
      throw err;
    }
  }

  async signInWithFirebase(idToken: string, fallbackEmail?: string | null): Promise<TokenPair> {
    try {
      const data = await this.request<TokenPair>('/auth/firebase', {
        method: 'POST',
        body: JSON.stringify({ id_token: idToken }),
      });
      if (!data?.access_token || !data.refresh_token || !data.user?.id) {
        throw new Error('Daybit returned an incomplete session. Please try again.');
      }
      this.setTokens(data);
      return data;
    } catch (err) {
      if (fallbackEmail && this.isNetworkOrServerDownError(err)) {
        const localData = this.createLocalSession(fallbackEmail, 'fb');
        this.setTokens(localData);
        return localData;
      }
      throw err;
    }
  }

  async getMe(): Promise<User> {
    if (this.isOfflineSession()) {
      const existing = this.getUser();
      if (existing) return existing;
    }
    return this.request<User>('/auth/me');
  }

  private getLocalTasksKey(): string {
    return `daybit.local_tasks.${this.getUser()?.id || 'default'}`;
  }

  private readLocalTasks(): Task[] {
    try {
      const raw = localStorage.getItem(this.getLocalTasksKey());
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  private writeLocalTasks(tasks: Task[]): void {
    try {
      localStorage.setItem(this.getLocalTasksKey(), JSON.stringify(tasks));
    } catch {}
  }

  async getTasks(params?: { place?: Place | 'All'; status?: TaskStatus; search?: string }): Promise<Task[]> {
    if (this.isOfflineSession()) {
      let list = this.readLocalTasks();
      if (params?.place && params.place !== 'All') {
        list = list.filter((t) => t.place === params.place);
      }
      if (params?.status) {
        list = list.filter((t) => t.status === params.status);
      }
      if (params?.search) {
        const q = params.search.toLowerCase();
        list = list.filter((t) => t.name.toLowerCase().includes(q) || (t.description || '').toLowerCase().includes(q));
      }
      return list;
    }

    const query = new URLSearchParams();
    if (params?.place && params.place !== 'All') query.set('place', params.place);
    if (params?.status) query.set('status', params.status);
    if (params?.search) query.set('search', params.search);

    const qs = query.toString();
    return this.request<Task[]>(`/tasks${qs ? `?${qs}` : ''}`);
  }

  async createTask(input: CreateTaskInput): Promise<Task> {
    if (this.isOfflineSession()) {
      const now = new Date().toISOString();
      const newTask: Task = {
        id: `local_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        user_id: this.getUser()?.id || 'local',
        name: input.name,
        description: input.description || '',
        place: input.place || 'Work',
        status: input.status || 'To Do',
        progress_done: input.progress_done ?? 0,
        progress_total: input.progress_total ?? 4,
        due_at: input.due_at ?? null,
        remind_at: input.remind_at ?? null,
        ringtone: input.ringtone || 'chime',
        tags: input.tags || [],
        attachment_count: input.attachment_count ?? 0,
        comment_count: input.comment_count ?? 0,
        assignees: input.assignees || [],
        created_at: now,
        updated_at: now,
      };
      const all = this.readLocalTasks();
      this.writeLocalTasks([newTask, ...all]);
      return newTask;
    }

    return this.request<Task>('/tasks', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async updateTask(id: string, input: UpdateTaskInput): Promise<Task> {
    if (this.isOfflineSession()) {
      const all = this.readLocalTasks();
      const now = new Date().toISOString();
      let updated: Task | null = null;
      const next = all.map((t) => {
        if (t.id === id) {
          updated = { ...t, ...input, updated_at: now } as Task;
          return updated;
        }
        return t;
      });
      this.writeLocalTasks(next);
      if (updated) return updated;
      throw new Error('Task not found');
    }

    return this.request<Task>(`/tasks/${id}`, {
      method: 'PUT',
      body: JSON.stringify(input),
    });
  }

  async deleteTask(id: string): Promise<{ success: boolean; deleted_id: string }> {
    if (this.isOfflineSession()) {
      const all = this.readLocalTasks();
      this.writeLocalTasks(all.filter((t) => t.id !== id));
      return { success: true, deleted_id: id };
    }

    return this.request<{ success: boolean; deleted_id: string }>(`/tasks/${id}`, {
      method: 'DELETE',
    });
  }

  async getDashboard(): Promise<DashboardStats> {
    if (this.isOfflineSession()) {
      const all = this.readLocalTasks();
      const total = all.length;
      const complete = all.filter((t) => t.status === 'Complete').length;
      const avg =
        total > 0
          ? all.reduce((sum, t) => sum + ((t.progress_done || 0) / (t.progress_total || 4)) * 100, 0) / total
          : 0;
      return {
        total_tasks: total,
        completed_percentage: total > 0 ? (complete / total) * 100 : 0,
        count_by_status: [],
        count_by_place: [],
        average_progress: avg,
      };
    }

    return this.request<DashboardStats>('/dashboard');
  }

  async getDashboardStats(): Promise<DashboardStats> {
    return this.getDashboard();
  }

  async respondToReminder(
    id: string,
    action: 'accept' | 'reject' | 'remind',
    remind_at?: string
  ): Promise<Task> {
    try {
      const res = await this.request<{ status: string; task: Task }>(`/tasks/${id}/respond`, {
        method: 'POST',
        body: JSON.stringify({ action, remind_at }),
      });
      return res.task;
    } catch {
      return this.updateTask(id, {
        status: action === 'accept' ? 'In Progress' : undefined,
        remind_at,
      });
    }
  }

  async postWhatsAppWebhook(payload: any): Promise<any> {
    return this.request<any>('/whatsapp/webhook', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  async inviteUser(taskId: string, toEmail: string): Promise<Invite> {
    return this.request<Invite>('/tasks/' + taskId + '/invite', {
      method: 'POST',
      body: JSON.stringify({ task_id: taskId, to_email: toEmail }),
    });
  }

  async getInvites(): Promise<Invite[]> {
    try {
      return await this.request<Invite[]>('/invites');
    } catch {
      return [];
    }
  }

  async respondToInvite(inviteId: string, state: 'accepted' | 'rejected'): Promise<Invite> {
    return this.request<Invite>(`/invites/${inviteId}/respond`, {
      method: 'POST',
      body: JSON.stringify({ state }),
    });
  }
}

export const api = new ApiClient();
