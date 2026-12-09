import { env } from "cloudflare:workers";
import { runStudyTool, studyTools } from "@/lib/study-admin";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const message = await request.json().catch(() => null) as { jsonrpc?: string; id?: string | number | null; method?: string; params?: { name?: string; arguments?: unknown } } | null;
  const response = (result: unknown) => Response.json({ jsonrpc: "2.0", id: message?.id ?? null, result }, { headers: { "Cache-Control": "no-store" } });
  if (!message || message.jsonrpc !== "2.0") return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid request" } }, { status: 400 });
  if (message.method === "server/discover") return response({ supportedVersions: ["2026-07-28"], capabilities: { tools: {} } });
  if (message.method === "initialize") return response({ protocolVersion: "2026-07-28", capabilities: { tools: {} }, serverInfo: { name: "learning-module", version: "1.0.0" } });
  if (message.method === "notifications/initialized") return new Response(null, { status: 202 });
  if (message.method === "tools/list") return response({ tools: studyTools });
  if (message.method === "tools/call") {
    const email = request.headers.get("oai-authenticated-user-email")?.trim().toLowerCase();
    if (!email || !env.SITE_MANAGER_EMAIL || email !== env.SITE_MANAGER_EMAIL.trim().toLowerCase()) {
      return response({ content: [{ type: "text", text: "Access denied" }], isError: true });
    }
    try {
      const result = await runStudyTool(message.params?.name ?? "", message.params?.arguments ?? {});
      return response({ content: [{ type: "text", text: JSON.stringify(result) }] });
    } catch (error) {
      return response({ content: [{ type: "text", text: error instanceof Error ? error.message : "Unable to save" }], isError: true });
    }
  }
  return Response.json({ jsonrpc: "2.0", id: message.id ?? null, error: { code: -32601, message: "Method not found" } }, { status: 404 });
}
