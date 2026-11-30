export type LoginState = "LoggedOut" | "LoggedIn" | "Locked";

type Account = { password: string; state: LoginState; failedAttempts: number };

export const MAX_FAILED_ATTEMPTS = 3;

/**
 * Requirements:
 *  - 3 consecutive wrong passwords lock the account.
 *  - A successful login resets the failed-attempt counter.
 *  - A locked account cannot log in, even with the right password.
 *  - An admin unlock returns the account to LoggedOut with a fresh counter.
 */
export class LoginService {
  private accounts = new Map<string, Account>();

  createUser(username: string, password: string): void {
    this.accounts.set(username, { password, state: "LoggedOut", failedAttempts: 0 });
  }

  login(username: string, password: string): LoginState {
    const acc = this.get(username);
    if (acc.state === "Locked") return acc.state;
    if (acc.state === "LoggedIn") return acc.state;

    if (password === acc.password) {
      acc.state = "LoggedIn";
    } else {
      acc.failedAttempts += 1;
      if (acc.failedAttempts >= MAX_FAILED_ATTEMPTS) acc.state = "Locked";
    }
    return acc.state;
  }

  logout(username: string): LoginState {
    const acc = this.get(username);
    if (acc.state === "LoggedIn") acc.state = "LoggedOut";
    return acc.state;
  }

  adminUnlock(username: string): LoginState {
    const acc = this.get(username);
    if (acc.state === "Locked") {
      acc.state = "LoggedOut";
      acc.failedAttempts = 0;
    }
    return acc.state;
  }

  state(username: string): LoginState {
    return this.get(username).state;
  }

  private get(username: string): Account {
    const acc = this.accounts.get(username);
    if (!acc) throw new Error(`Unknown user ${username}`);
    return acc;
  }
}
