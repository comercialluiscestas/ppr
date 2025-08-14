export type MaterialType = "madeira" | "aco-inox" | "marmore" | "ferro";
export type ViewType = "normal" | "3d" | "top-view";

const FUNCTION_URL = "https://wswzaeeopiagzjjktwik.supabase.co/functions/v1/sketch-to-object";

export async function generateRealisticObject(
  sketchDataUrl: string,
  material: MaterialType,
  viewType: ViewType,
  chatInstructions?: string,
  authToken?: string
): Promise<{ image: string }> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }

  const response = await fetch(FUNCTION_URL, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      sketchDataUrl,
      material,
      viewType,
      chatInstructions
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Falha ao gerar objeto (${response.status}): ${errorText}`);
  }

  const result = await response.json();
  if (!result.image) {
    throw new Error("Resposta inválida do servidor");
  }

  return result;
}