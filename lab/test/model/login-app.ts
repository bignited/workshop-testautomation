import type { APIRequestContext } from "@playwright/test";
import type { LoginState } from "../../src/auth/login-service";

/**
 * Thin adapter over the real system (here: the login API).
 * Model-based commands talk to this, never to HTTP directly.
 */
export class LoginApp {
  private constructor(
    private readonly request: APIRequestContext,
    readonly username: string,
    private readonly password: string,
  ) {}

  /** Every model run needs its own user, or runs influence each other. */
  static async withFreshUser(request: APIRequestContext): Promise<LoginApp> {
    const res = await request.post("/api/test-users");
    const { username, password } = await res.json();
    return new LoginApp(request, username, password);
  }

  async loginWithCorrectPassword(): Promise<void> {
    await this.request.post("/api/login", { data: { username: this.username, password: this.password } });
  }

  async loginWithWrongPassword(): Promise<void> {
    await this.request.post("/api/login", { data: { username: this.username, password: "wrong-password" } });
  }

  async logout(): Promise<void> {
    await this.request.post("/api/logout", { data: { username: this.username } });
  }

  async adminUnlock(): Promise<void> {
    await this.request.post("/api/admin/unlock", { data: { username: this.username } });
  }

  async currentState(): Promise<LoginState> {
    const res = await this.request.get(`/api/users/${this.username}/state`);
    return (await res.json()).state;
  }
}
