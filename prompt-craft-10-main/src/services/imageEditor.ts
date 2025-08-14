export type PresetKey = "ig-square" | "ig-portrait" | "story" | "fb-horizontal";
export type Mode = "normal" | "3d";
export type OutputFormat = "png" | "jpeg";

const FUNCTION_URL = "https://wswzaeeopiagzjjktwik.supabase.co/functions/v1/image-editor";

export interface EditImageParams {
  design: File; // design/pattern to wrap
  object: File; // target object to be wrapped
  mask?: File | null;
  preset: PresetKey;
  mode: Mode;
  context: string; // concatenated chat instructions
  format: OutputFormat;
}

export async function editImageViaEdge({ design, object, mask, preset, mode, context, format }: EditImageParams, accessToken?: string) {
  const form = new FormData();
  form.append("design", design);
  form.append("object", object);
  if (mask) form.append("mask", mask);
  form.append("preset", preset);
  form.append("mode", mode);
  form.append("context", context);
  form.append("format", format);

  const headers: HeadersInit = {};
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const res = await fetch(FUNCTION_URL, {
    method: "POST",
    headers,
    body: form,
  });

  if (!res.ok) {
    let details = "";
    try { details = await res.text(); } catch {}
    throw new Error(`Falha ao gerar imagem (${res.status}) ${details}`);
  }

  const json = await res.json();
  if (!json?.image) throw new Error("Resposta inválida do servidor");
  return json as { image: string; meta: { width: number; height: number; preset: PresetKey; mode: Mode } };
}
