import { test } from "@playwright/test";
import fc from "fast-check";
import { LoginApp } from "./login-app";
import { WrongPassword, type Model } from "./login.model";

test("login behaves like the model for any sequence of actions", async ({ request }) => {
  const commands = fc.commands(
    [
      fc.constant(new WrongPassword()),
      // TODO step 4: add your new commands here
    ],
    { maxCommands: 10 },
  );

  await fc.assert(
    fc.asyncProperty(commands, async (cmds) => {
      const setup = async () => ({
        model: { state: "LoggedOut", failures: 0 } as Model,
        real: await LoginApp.withFreshUser(request),
      });
      await fc.asyncModelRun(setup, cmds);
    }),
    { numRuns: 30 },
  );
});
