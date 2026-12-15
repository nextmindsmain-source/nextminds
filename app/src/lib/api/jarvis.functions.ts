// JARVIS: a chat assistant running on OpenRouter's free models. The API key stays on the
// server (OPENROUTER_API_KEY) and only signed-in admins may use it.
import { createClient } from "@supabase/supabase-js";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase";

const AUTO = "openrouter/free";

/**
 * Reads a secret. Locally it comes from app/.env (process.env). On Cloudflare it comes from
 * Settings > Variables and Secrets, which is process.env with nodejs_compat and otherwise
 * the Worker's env binding.
 */
async function secret(name: string): Promise<string | undefined> {
  const fromProcess = process.env[name];
  if (fromProcess) return fromProcess;
  try {
    const mod = "cloudflare:workers";
    const { env } = (await import(/* @vite-ignore */ mod)) as { env?: Record<string, unknown> };
    const value = env?.[name];
    return typeof value === "string" && value ? value : undefined;
  } catch {
    return undefined;
  }
}

/** Only free models are ever sent to OpenRouter, so a chat can't incur charges. */
const isFree = (model: string) => model === AUTO || model.endsWith(":free");

async function requireAdmin(token: string) {
  // The sample-data preview (/admin?demo) has no session; it only works on a local dev server.
  if (import.meta.env.DEV && token === "demo") return;
  const sb = createClient(SUPABASE_URL, SUPABASE_KEY, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await sb.rpc("is_admin");
  if (error || data !== true) throw new Error("Please sign in as an admin to use JARVIS.");
}

export const jarvisStatus = createServerFn({ method: "GET" }).handler(async () => ({
  configured: Boolean(await secret("OPENROUTER_API_KEY")),
}));

export type FreeModel = { id: string; name: string; context: number };

export const jarvisModels = createServerFn({ method: "GET" }).handler(async (): Promise<FreeModel[]> => {
  // The model list is public, so it needs no key.
  const res = await fetch("https://openrouter.ai/api/v1/models");
  if (!res.ok) throw new Error(`OpenRouter returned ${res.status}`);
  const { data } = (await res.json()) as {
    data: { id: string; name: string; context_length?: number; architecture?: { output_modalities?: string[] } }[];
  };
  return data
    .filter((m) => m.id.endsWith(":free") && (m.architecture?.output_modalities?.includes("text") ?? true))
    .map((m) => ({ id: m.id, name: m.name.replace(/\s*\(free\)$/i, ""), context: m.context_length ?? 0 }))
    .sort((a, b) => a.name.localeCompare(b.name));
});

const chatInput = z.object({
  token: z.string().min(1).max(4000),
  model: z.string().max(200).refine(isFree, "Only free models are allowed."),
  system: z.string().max(4000),
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(20000) }))
    .min(1)
    .max(40),
});

export const jarvisChat = createServerFn({ method: "POST" })
  .validator(chatInput)
  .handler(async ({ data }) => {
    await requireAdmin(data.token);
    const key = await secret("OPENROUTER_API_KEY");
    if (!key) throw new Error("No OpenRouter key on the server yet. Add OPENROUTER_API_KEY and restart.");
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json", "x-title": "JARVIS" },
      body: JSON.stringify({
        model: data.model,
        messages: [{ role: "system", content: data.system }, ...data.messages],
      }),
    });
    const json = (await res.json().catch(() => ({}))) as {
      model?: string;
      choices?: { message?: { content?: string } }[];
      error?: { message?: string };
    };
    if (res.status === 429) throw new Error("That free model is busy or you've hit today's free limit. Try another model or wait a little.");
    if (!res.ok || json.error) throw new Error(json.error?.message ?? `OpenRouter returned ${res.status}`);
    const reply = json.choices?.[0]?.message?.content?.trim();
    if (!reply) throw new Error("The model sent an empty reply. Try again or pick another model.");
    return { reply, model: json.model ?? data.model };
  });
