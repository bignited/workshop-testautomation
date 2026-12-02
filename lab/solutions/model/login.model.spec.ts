import { test } from "@playwright/test";
import fc from "fast-check";
import { LoginApp } from "../../test/model/login-app";
import { WrongPassword, CorrectLogin, Logout, AdminUnlock, CorrectLoginWhileLocked, type Model } from "./login.model";

// Expected to FAIL: a successful login does not reset the failed-attempt counter.
// Typical shrunk counterexample: [WrongPassword, WrongPassword, CorrectLogin, Logout, WrongPassword]
test("login behaves like the model for any sequence of actions", async ({ request }) => {
  const commands = fc.commands(
    [
      fc.constant(new WrongPassword()),
      fc.constant(new CorrectLogin()),
      fc.constant(new Logout()),
      fc.constant(new AdminUnlock()),
      fc.constant(new CorrectLoginWhileLocked()),
    ],
    { maxCommands: 15, size: "max" },   // favour long sequences: the bugs live in the long ones
  );

  await fc.assert(
    fc.asyncProperty(commands, async (cmds) => {
      const setup = async () => ({
        model: { state: "LoggedOut", failures: 0 } as Model,
        real: await LoginApp.withFreshUser(request),
      });
      await fc.asyncModelRun(setup, cmds);
    }),
    { numRuns: 300 },   // API calls are cheap; through the UI you would run far fewer
  );
});
