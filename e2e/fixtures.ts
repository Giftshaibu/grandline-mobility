import { test as base, expect } from "@playwright/test";

// General journeys start after welcome; welcome-session.spec.ts covers the dialog itself.
export const test = base.extend({
  context: async ({ context }, use) => {
    await context.addInitScript(() => {
      sessionStorage.setItem("grandline:welcome:mobility:dismissed", "1");
    });
    await use(context);
  },
});
export { expect };
