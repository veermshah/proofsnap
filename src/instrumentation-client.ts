import { initBotId } from "botid/client/core";

// Adds Vercel BotID challenge headers to proof-check requests so /api/check can turn away scripts
// before it starts a sandbox or calls a model.
initBotId({
  protect: [{ path: "/api/check", method: "POST" }],
});
