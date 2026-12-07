const MAX_BODY_BYTES = 2048;
const EMAIL = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

function reply(status, ok = false, headers = {}) {
  return Response.json({ ok }, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });
}

export async function onRequest({ request, env }) {
  if (request.method !== "POST") {
    return reply(405, false, { Allow: "POST" });
  }
  if (request.headers.get("Origin") !== new URL(request.url).origin) {
    return reply(403);
  }
  const mediaType = request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase();
  if (mediaType !== "application/json") {
    return reply(415);
  }
  if (Number(request.headers.get("Content-Length")) > MAX_BODY_BYTES) {
    return reply(413);
  }
  if (!request.body) {
    return reply(400);
  }

  let fields;
  const reader = request.body.getReader();
  const bytes = new Uint8Array(MAX_BODY_BYTES);
  let size = 0;

  try {
    for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
      if (size + chunk.value.byteLength > MAX_BODY_BYTES) {
        reader.cancel().catch(() => {});
        return reply(413);
      }
      bytes.set(chunk.value, size);
      size += chunk.value.byteLength;
    }
    fields = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes.subarray(0, size)));
  } catch {
    return reply(400);
  } finally {
    reader.releaseLock();
  }

  if (typeof fields?.email !== "string" ||
      (fields.website !== undefined && typeof fields.website !== "string")) {
    return reply(400);
  }

  const email = fields.email.trim();
  if (email.length > 254 || email.indexOf("@") > 64 || !EMAIL.test(email)) {
    return reply(400);
  }
  if (fields.website) {
    return reply(200, true);
  }

  try {
    const result = await env.WAITLIST_DB.prepare(
      "INSERT INTO waitlist (email) VALUES (?) ON CONFLICT(email) DO NOTHING"
    ).bind(email.toLowerCase()).run();
    return result.success ? reply(200, true) : reply(503);
  } catch {
    return reply(503);
  }
}
