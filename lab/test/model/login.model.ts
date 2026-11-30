import fc from "fast-check";
import { expect } from "@playwright/test";
import type { LoginApp } from "./login-app";

/*
 * Lab 10. The state machine (from the requirements in src/auth/login-service.ts):
 *
 *                  wrong password (failures < 3)
 *                     +----------+
 *                     v          |
 *    +-----------+  correct   +--+--------+
 *    | LoggedOut |----------->| LoggedIn  |
 *    +-----------+<-----------+-----------+
 *          |         logout
 *          | wrong password (3rd failure)
 *          v
 *    +-----------+
 *    |  Locked   |---- admin unlock ----> LoggedOut
 *    +-----------+
 *
 * Each EDGE becomes a command:
 *   check() = when is this action allowed?          (the guard on the edge)
 *   run()   = do it on the real system, update the model, compare real state with the model
 */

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

// TODO step 3: CorrectLogin  (allowed when LoggedOut; a successful login resets the failure counter)
// TODO step 3: Logout        (allowed when LoggedIn)
// TODO step 3: AdminUnlock   (allowed when Locked; back to LoggedOut with a fresh counter)
