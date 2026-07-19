const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;
const proxyBase = ((import.meta.env.VITE_HMS_PROXY_URL as string | undefined) || `${supabaseUrl}/functions/v1/hms-proxy`).replace(/\/$/, "");
export const hmsPrebuiltBase = ((import.meta.env.VITE_HMS_PREBUILT_BASE as string | undefined) || "https://app.100ms.live/meeting/").replace(/\/?$/, "/");
const r2PublicBase = ((import.meta.env.VITE_R2_PUBLIC_BASE as string | undefined) || "").replace(/\/$/, "");

async function request<T>(path: string, method: "GET" | "POST" = "POST", body?: object) {
  const response = await fetch(`${proxyBase}/${path.replace(/^\//, "")}`, { method, headers: { Authorization: `Bearer ${anonKey}`, apikey: anonKey, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  if (!response.ok) throw new Error((await response.text()) || `100ms request failed (${response.status})`);
  return response.json() as Promise<T>;
}

export async function createRoomWithCodes(title: string, description?: string) {
  const name = `${title.toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").slice(0, 45)}-${Date.now().toString(36)}`;
  const room = await request<{ id: string }>("rooms", "POST", { name, description: description || title });
  const codes = await request<{ data: { code: string; role: string }[] }>(`room-codes/room/${room.id}`, "POST");
  const host = codes.data.find((item) => ["host", "teacher", "broadcaster"].includes(item.role)) ?? codes.data[0];
  const guest = codes.data.find((item) => ["guest", "student", "viewer", "hls-viewer"].includes(item.role)) ?? codes.data[1] ?? codes.data[0];
  if (!host?.code || !guest?.code) throw new Error("100ms room was created without usable room codes.");
  return { roomId: room.id, teacherCode: host.code, studentCode: guest.code };
}

export async function startRecording(roomId: string, teacherCode: string) {
  return request(`recordings/room/${roomId}/start`, "POST", { meeting_url: `${hmsPrebuiltBase}${teacherCode}`, resolution: { width: 1280, height: 720 }, record: true });
}

export async function stopRecording(roomId: string) {
  return request(`recordings/room/${roomId}/stop`, "POST", {});
}

function assetUrl(asset: Record<string, unknown>) {
  const direct = [asset.presigned_url, asset.url, asset.location, asset.download_url].find((value) => typeof value === "string" && /^https?:\/\//i.test(value));
  if (direct) return direct as string;
  const raw = (asset.path || asset.location) as string | undefined;
  if (!raw || !r2PublicBase) return null;
  return `${r2PublicBase}/${raw.replace(/^(r2|s3):\/\/[^/]+\//, "").replace(/^\/+/, "")}`;
}

export async function getLatestRecordingUrl(roomId: string) {
  try {
    const assets = await request<{ data?: Record<string, unknown>[]; recording_assets?: Record<string, unknown>[] }>(`recording-assets?room_id=${roomId}`, "GET");
    const rows = assets.data || assets.recording_assets || [];
    const completed = rows.filter((item) => !item.status || item.status === "completed").sort((a, b) => new Date(String(b.created_at || 0)).getTime() - new Date(String(a.created_at || 0)).getTime());
    const preferred = completed.find((item) => item.type === "room-composite" || item.type === "composite");
    for (const item of preferred ? [preferred, ...completed] : completed) { const url = assetUrl(item); if (url) return url; }
  } catch { /* fall back to recording jobs */ }
  const jobs = await request<{ data?: Record<string, unknown>[] }>(`recordings?room_id=${roomId}`, "GET");
  for (const job of jobs.data || []) {
    if (job.status && job.status !== "completed") continue;
    const nested = (job.recording_assets || job.assets || []) as Record<string, unknown>[];
    for (const item of nested) { const url = assetUrl(item); if (url) return url; }
    const url = assetUrl(job); if (url) return url;
  }
  return null;
}
