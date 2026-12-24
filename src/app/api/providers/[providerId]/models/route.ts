import { NextResponse } from "next/server";
import { currentUser } from "@/lib/session";
import { decrypt } from "@/lib/crypto";
import { userQuery } from "@/lib/db";

export const dynamic = "force-dynamic";
type ProviderRow = { id: string; provider_type: string; api_base_url: string; api_key_encrypted: string; name: string };

export async function GET(_: Request, context: { params: Promise<{ providerId: string }> }) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const { providerId } = await context.params;
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) return NextResponse.json({ error: "Credential encryption is not configured." }, { status: 503 });
  try {
    const result = await userQuery<ProviderRow>(user.id, "select id,provider_type,api_base_url,api_key_encrypted,name from provider_connections where id=$1 and enabled=true", [providerId]);
    const provider = result.rows[0];
    if (!provider) return NextResponse.json({ error: "Provider connection not found." }, { status: 404 });
    const key = decrypt(provider.api_key_encrypted, secret);
    const endpoint = provider.provider_type === "anthropic" ? "https://api.anthropic.com/v1/models?limit=1000" : provider.api_base_url.replace(/\/$/, "") + "/models";
    const headers: Record<string,string> = provider.provider_type === "anthropic"
      ? { "x-api-key": key, "anthropic-version": "2023-06-01", Accept: "application/json" }
      : { Authorization: "Bearer " + key, Accept: "application/json" };
    const response = await fetch(endpoint, { headers, signal: AbortSignal.timeout(12000), cache: "no-store" });
    if (!response.ok) return NextResponse.json({ error: response.status === 401 ? "Provider rejected this API key." : "Could not retrieve the provider model catalogue." }, { status: response.status === 401 ? 400 : 502 });
    const body = await response.json() as { data?: Array<{ id?: string; name?: string; display_name?: string }>; models?: Array<{ id?: string; name?: string; display_name?: string }> };
    const raw = body.data || body.models || [];
    const models = raw.filter((item) => typeof item.id === "string" && item.id.length > 0).map((item) => ({ id: item.id as string, name: item.display_name || item.name || item.id as string })).sort((a,b) => a.name.localeCompare(b.name));
    return NextResponse.json({ provider: { id: provider.id, name: provider.name, type: provider.provider_type }, models }, { headers: { "Cache-Control": "no-store" } });
  } catch (cause) {
    const message = cause instanceof Error && cause.name === "TimeoutError" ? "Provider request timed out." : "Could not connect to the provider.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
