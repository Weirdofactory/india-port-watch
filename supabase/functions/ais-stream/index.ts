import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  const apiKey = Deno.env.get("AISSTREAM_API_KEY");
  if (req.method === "GET") {
    return Response.json({ provider: "AISStream", configured: Boolean(apiKey), region: "India", note: "AIS coverage depends on receiving stations and may be incomplete." }, { headers: corsHeaders });
  }
  if ((req.headers.get("upgrade") || "").toLowerCase() !== "websocket") {
    return Response.json({ ok: false, message: "Use WebSocket for the live AIS stream." }, { status: 426, headers: corsHeaders });
  }
  const protocols = (req.headers.get("sec-websocket-protocol") || "").split(",").map((p) => p.trim());
  const jwt = protocols.find((p) => p.startsWith("jwt-"))?.slice(4);
  if (!jwt) return new Response("Supabase sign-in required", { status: 401 });
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const keySet = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
  const publishableKey = keySet ? JSON.parse(keySet).default : Deno.env.get("SUPABASE_ANON_KEY");
  if (!supabaseUrl || !publishableKey) return new Response("Supabase auth configuration missing", { status: 500 });
  const authClient = createClient(supabaseUrl, publishableKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await authClient.auth.getUser(jwt);
  if (error || !data.user) return new Response("Invalid or expired Supabase session", { status: 401 });
  if (!apiKey) return new Response("AISSTREAM_API_KEY is not configured", { status: 503 });
  const { socket: client, response } = Deno.upgradeWebSocket(req, { protocol: "ipw-v1" });
  let upstream: WebSocket | null = null;
  let closed = false;
  const keepAlive = new Promise<void>((resolve) => {
    client.onclose = () => { closed = true; try { upstream?.close(1000, "Client disconnected"); } catch { /* closed */ } resolve(); };
    client.onerror = () => { closed = true; try { upstream?.close(); } catch { /* closed */ } resolve(); };
  });
  EdgeRuntime.waitUntil(keepAlive);
  client.onopen = () => {
    upstream = new WebSocket("wss://stream.aisstream.io/v0/stream");
    upstream.binaryType = "arraybuffer";
    upstream.onopen = () => {
      upstream?.send(JSON.stringify({
        APIKey: apiKey,
        BoundingBoxes: [[[6.0, 67.0], [37.5, 97.5]]],
        FilterMessageTypes: ["PositionReport", "StandardClassBPositionReport", "ExtendedClassBPositionReport", "ShipStaticData", "StaticDataReport"]
      }));
      if (client.readyState === WebSocket.OPEN) client.send(JSON.stringify({ kind: "status", state: "connected", provider: "AISStream", region: "India" }));
    };
    upstream.onmessage = (event) => {
      if (closed || client.readyState !== WebSocket.OPEN) return;
      try {
        let raw = event.data;
        if (raw instanceof ArrayBuffer) raw = new TextDecoder().decode(raw);
        if (typeof raw !== "string") return;
        const message = JSON.parse(raw);
        if (message.error) client.send(JSON.stringify({ kind: "provider_error", message: String(message.error) }));
        else client.send(JSON.stringify({ kind: "ais", data: message }));
      } catch (err) { console.error("AIS forwarding error", err); }
    };
    upstream.onerror = () => { if (client.readyState === WebSocket.OPEN) client.send(JSON.stringify({ kind: "status", state: "error", message: "AISStream connection error" })); };
    upstream.onclose = () => {
      if (!closed && client.readyState === WebSocket.OPEN) {
        client.send(JSON.stringify({ kind: "status", state: "reconnect", message: "AIS upstream disconnected" }));
        client.close(1012, "AIS upstream closed");
      }
    };
  };
  return response;
});
