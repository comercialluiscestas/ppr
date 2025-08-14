import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { Image } from "https://deno.land/x/imagescript@1.3.0/mod.ts";
import { encode as b64encode } from "https://deno.land/std@0.168.0/encoding/base64.ts";
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const OPENAI_API_URL = "https://api.openai.com/v1/images/edits";

// Map presets to exact output sizes and closest OpenAI-supported sizes
const PRESETS: Record<string, { w: number; h: number; openai: "1024x1024" | "1024x1536" | "1536x1024" }> = {
  "ig-square": { w: 1080, h: 1080, openai: "1024x1024" },
  "ig-portrait": { w: 1080, h: 1350, openai: "1024x1536" },
  story: { w: 1080, h: 1920, openai: "1024x1536" },
  "fb-horizontal": { w: 1200, h: 630, openai: "1536x1024" },
};

const BASE_PROMPTS = {
  normal: `Aprimore o realismo mantendo aparência, cores e detalhes da imagem original.
- Correção de luz e contraste com textura natural e nitidez controlada.
- Preserve materiais originais (madeira, metal, tecido, plástico) e seus microdetalhes.
- NÃO aplique ou altere vidro, acrílico, espelhos, telas, lentes ou superfícies altamente reflexivas; mantenha transparência, reflexos e brilhos intactos.`,
  threeD: `Converter para um visual 3D realista (PBR), iluminação de estúdio suave e sombras físicas.
- Proporções fiéis ao original e materiais realistas, sem caricatura.
- NÃO alterar vidro/espelhos/telas/lentes; preservar transparência e reflexos reais.
- Realce microtextura e fidelidade de bordas do objeto sem over-sharpen.`,
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const apiKey = Deno.env.get("OPENAI_API_KEY");
  if (!apiKey) {
    return new Response(JSON.stringify({ error: "OPENAI_API_KEY is not set" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const contentType = req.headers.get("content-type") || "";

    if (contentType.includes("multipart/form-data")) {
      const form = await req.formData();

      const object = form.get("object") || form.get("image");
      const design = form.get("design");
      const mask = form.get("mask");
      const mode = String(form.get("mode") || "normal"); // normal | 3d
      const presetKey = String(form.get("preset") || "ig-square");
      const returnFormat = String(form.get("format") || "png"); // png | jpeg
      const context = String(form.get("context") || ""); // concatenated chat instructions

      if (!(object instanceof File)) {
        return new Response(
          JSON.stringify({ error: "Missing 'object' (or legacy 'image') file (PNG/JPG up to ~25MB)." }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      if (!PRESETS[presetKey]) {
        return new Response(JSON.stringify({ error: "Invalid preset." }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { w: targetW, h: targetH, openai } = PRESETS[presetKey];

      // Compose prompt
      const basePrompt = mode === "3d" ? BASE_PROMPTS.threeD : BASE_PROMPTS.normal;
      let fullPrompt = basePrompt;
      if (design instanceof File) {
        const extraRules: string[] = [
          "Aplique o design anexado (segunda imagem) somente nas superfícies opacas do objeto, respeitando perspectiva, luz e sombras.",
          mask instanceof File
            ? "Use a máscara fornecida: aplique APENAS na área não mascarada; não ultrapasse bordas."
            : "Evite cobrir áreas transparentes/reflexivas (vidros, acrílico, espelhos, telas, lentes, cromados). Preserve transparência, reflexos e brilhos.",
          "Melhore o detalhamento fino da estampa (alta frequência) mantendo bordas nítidas e repetição consistente, sem embaçar ou distorcer.",
          "Preserve a textura e o relevo do material do objeto (costuras, dobras, poros, fibras), fazendo o design parecer impresso/laminado no material.",
          "Mantenha escala realista do padrão, sem esticar exageradamente. Corrija moiré/aliasing se aparecer.",
        ];
        fullPrompt = [basePrompt, ...extraRules, context ? `Instruções adicionais: ${context}` : ""]
          .filter(Boolean)
          .join("\n");
      } else {
        fullPrompt = context ? `${basePrompt}\nInstruções adicionais: ${context}` : basePrompt;
      }

      // Build multipart form for OpenAI
      const openaiForm = new FormData();
      openaiForm.append("model", "gpt-image-1");
      openaiForm.append("size", openai);
      openaiForm.append("prompt", fullPrompt);
      
      // Use array syntax for all images to avoid parameter conflicts
      openaiForm.append("image[]", object as File, (object as File).name || "object.png");
      if (design instanceof File) {
        openaiForm.append("image[]", design, design.name || "design.png");
      }
      if (mask instanceof File) {
        openaiForm.append("mask", mask, mask.name || "mask.png");
      }

      const oaRes = await fetch(OPENAI_API_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
        body: openaiForm,
      });

      if (!oaRes.ok) {
        const errText = await oaRes.text();
        return new Response(
          JSON.stringify({ error: "OpenAI request failed", details: errText }),
          { status: oaRes.status, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const data = await oaRes.json();
      const b64 = data?.data?.[0]?.b64_json as string | undefined;
      if (!b64) {
        return new Response(JSON.stringify({ error: "No image returned by OpenAI" }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Decode base64 -> ImageScript Image
      const raw = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
      const img = await Image.decode(raw);

      // Cover resize and center crop to exact preset
      const scale = Math.max(targetW / img.width, targetH / img.height);
      const newW = Math.round(img.width * scale);
      const newH = Math.round(img.height * scale);
      const resized = img.resize(newW, newH);

      const x = Math.max(0, Math.floor((newW - targetW) / 2));
      const y = Math.max(0, Math.floor((newH - targetH) / 2));
      const cropped = resized.crop(x, y, targetW, targetH);

      const mime = returnFormat === "jpeg" ? Image.MIME_JPEG : Image.MIME_PNG;
      const encoded = await cropped.encode(mime, 90);
      const outB64 = b64encode(encoded);
      const dataUrl = `data:${returnFormat === "jpeg" ? "image/jpeg" : "image/png"};base64,${outB64}`;

      return new Response(
        JSON.stringify({
          image: dataUrl,
          meta: { width: targetW, height: targetH, preset: presetKey, mode },
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Non-multipart JSON fallback (base64 payloads)
    const body = await req.json();
    return new Response(
      JSON.stringify({ error: "Use multipart/form-data with 'image' file." }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("image-editor error", err);
    return new Response(
      JSON.stringify({ error: "Unexpected error", details: String((err as Error).message || err) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
