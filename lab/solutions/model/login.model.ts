import fc from "fast-check";
import { expect } from "@playwright/test";
import type { LoginApp } from "../../test/model/login-app";

export type Model = { state: "LoggedOut" | "LoggedIn" | "Locked"; failures: number };

export class WrongPassword implements fc.AsyncCommand<Model, LoginApp> {
  check = (m: Readonly<Model>) => m.state === "LoggedOut";
  async run(m: Model, app: LoginApp) {
    await app.loginWithWrongPassword();
    m.failures += 1;
    if (m.failures >= 3) m.state = "Locked";
    expect(await app.currentState()).toBe(m.state);
  }
  toString = () => "WrongPassword";
}

export class CorrectLogin implements fc.AsyncCommand<Model, LoginApp> {
  check = (m: Readonly<Model>) => m.state === "LoggedOut";
  async run(m: Model, app: LoginApp) {
    await app.loginWithCorrectPassword();
    m.state = "LoggedIn";
    m.failures = 0; // the requirement: a successful login resets the counter
    expect(await app.currentState()).toBe(m.state);
  }
  toString = () => "CorrectLogin";
}

export class Logout implements fc.AsyncCommand<Model, LoginApp> {
  check = (m: Readonly<Model>) => m.state === "LoggedIn";
  async run(m: Model, app: LoginApp) {
    await app.logout();
    m.state = "LoggedOut";
    expect(await app.currentState()).toBe(m.state);
  }
  toString = () => "Logout";
}

export class AdminUnlock implements fc.AsyncCommand<Model, LoginApp> {
  check = (m: Readonly<Model>) => m.state === "Locked";
  async run(m: Model, app: LoginApp) {
    await app.adminUnlock();
    m.state = "LoggedOut";
    m.failures = 0;
    expect(await app.currentState()).toBe(m.state);
  }
  toString = () => "AdminUnlock";
}

/** A locked account must stay locked, even with the right password. Allowed only when Locked. */
export class CorrectLoginWhileLocked implements fc.AsyncCommand<Model, LoginApp> {
  check = (m: Readonly<Model>) => m.state === "Locked";
  async run(m: Model, app: LoginApp) {
    await app.loginWithCorrectPassword();
    expect(await app.currentState()).toBe("Locked");
  }
  toString = () => "CorrectLoginWhileLocked";
}
