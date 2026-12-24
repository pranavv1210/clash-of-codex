import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { currentUser } from "@/lib/session";
import { encrypt } from "@/lib/crypto";
import { userQuery } from "@/lib/db";
import { requireCsrf } from "@/lib/security";

export const dynamic = "force-dynamic";
const schema = z.object({
  providerType: z.enum(["openai", "anthropic", "openai_compatible"]),
  name: z.string().trim().min(1).max(80),
  apiKey: z.string().min(10).max(500),
  apiBaseUrl: z.string().url().optional().or(z.literal("")),
});

function safeBaseUrl(value: string) {
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
    const blocked = host === "localhost" || host.endsWith(".local") || host.endsWith(".internal") || host === "metadata.google.internal" || host.startsWith("127.") || host.startsWith("10.") || host.startsWith("192.168.") || host.startsWith("169.254.") || host === "::1" || /^172\.(1[6-9]|2\d|3[01])\./.test(host);
    return url.protocol === "https:" && !blocked && !url.username && !url.password && !url.hash;
  } catch { return false; }
}

export async function GET() {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  try {
    const result = await userQuery(user.id, "select id,provider_type,name,api_base_url,enabled,created_at,updated_at,(api_key_encrypted is not null) as configured from provider_connections order by created_at desc");
    return NextResponse.json({ providers: result.rows }, { headers: { "Cache-Control": "no-store" } });
  } catch { return NextResponse.json({ error: "Provider vault is unavailable." }, { status: 503 }); }
}

export async function POST(req: NextRequest) {
  const denied = await requireCsrf(req);
  if (denied) return denied;
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Check the provider name, type and API key." }, { status: 400 });
  const data = parsed.data;
  const baseUrl = data.providerType === "openai" ? "https://api.openai.com/v1" : data.providerType === "anthropic" ? "https://api.anthropic.com/v1" : data.apiBaseUrl || "";
  if (!baseUrl || (data.providerType === "openai_compatible" && !safeBaseUrl(baseUrl))) return NextResponse.json({ error: "OpenAI-compatible endpoints must use a public HTTPS URL." }, { status: 400 });
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) return NextResponse.json({ error: "Credential encryption is not configured." }, { status: 503 });
  try {
    const inserted = await userQuery<{ id: string; provider_type: string; name: string; api_base_url: string; enabled: boolean; created_at: string }>(user.id,
      "insert into provider_connections(user_id,provider_type,name,api_base_url,api_key_encrypted) values($1,$2,$3,$4,$5) returning id,provider_type,name,api_base_url,enabled,created_at",
      [user.id, data.providerType, data.name, baseUrl, encrypt(data.apiKey, secret)]);
    return NextResponse.json({ provider: inserted.rows[0] }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (cause) {
    const message = cause instanceof Error && cause.message.includes("unique") ? "A provider with this name already exists." : "Provider could not be saved.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
