import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.55.0';

const openAIApiKey = Deno.env.get('OPENAI_API_KEY');
const supabaseUrl = Deno.env.get('SUPABASE_URL');
const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

const supabase = createClient(supabaseUrl!, supabaseKey!);

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const MATERIAL_DESCRIPTIONS = {
  madeira: "madeira natural com veios e texturas realistas, acabamento fosco ou envernizado",
  "aco-inox": "aço inoxidável polido com reflexos metálicos, superfície lisa e brilhante",
  marmore: "mármore com veios naturais, superfície polida com reflexos suaves",
  ferro: "ferro com textura rugosa, pode ter oxidação leve, acabamento escuro fosco"
};

const VIEW_DESCRIPTIONS = {
  normal: "vista frontal em perspectiva natural",
  "3d": "renderização 3D profissional com iluminação de estúdio, sombras realistas e profundidade",
  "top-view": "vista superior (planta), perspectiva de cima para baixo"
};

serve(async (req) => {
  console.log('Sketch-to-object function called');
  
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  // Verify user authentication
  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return new Response(
      JSON.stringify({ error: 'Authentication required' }),
      { 
        status: 401, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }

  const { data: { user }, error: authError } = await supabase.auth.getUser(
    authHeader.replace('Bearer ', '')
  );

  if (authError || !user) {
    return new Response(
      JSON.stringify({ error: 'Invalid authentication' }),
      { 
        status: 401, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }

  if (!openAIApiKey) {
    console.error('OpenAI API key not found');
    return new Response(
      JSON.stringify({ error: 'OpenAI API key not configured' }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }

  try {
    const { sketchDataUrl, material, viewType, chatInstructions } = await req.json();
    console.log('Request params:', { material, viewType, hasSketch: !!sketchDataUrl, hasChatInstructions: !!chatInstructions });

    if (!sketchDataUrl) {
      return new Response(
        JSON.stringify({ error: 'Sketch data URL is required' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Remove data URL prefix to get just the base64 data
    const base64Data = sketchDataUrl.replace(/^data:image\/[a-z]+;base64,/, '');
    
    const materialDesc = MATERIAL_DESCRIPTIONS[material as keyof typeof MATERIAL_DESCRIPTIONS] || MATERIAL_DESCRIPTIONS.madeira;
    const viewDesc = VIEW_DESCRIPTIONS[viewType as keyof typeof VIEW_DESCRIPTIONS] || VIEW_DESCRIPTIONS.normal;

    let prompt = `Transformar este esboço/desenho em um objeto fotorealista feito de ${materialDesc}.

INSTRUÇÕES CRÍTICAS:
- Respeitar EXATAMENTE a forma e proporções do esboço fornecido
- Material: ${materialDesc}
- Perspectiva: ${viewDesc}
- Qualidade fotorealista com iluminação profissional
- Manter as dimensões e formato do desenho original
- Adicionar detalhes realistas do material sem alterar a forma base
- Fundo neutro (branco ou gradiente sutil)
- Sombras naturais para dar volume
- Textura e propriedades físicas realistas do material escolhido`;

    // Add chat instructions if provided
    if (chatInstructions && chatInstructions.trim()) {
      prompt += `

INSTRUÇÕES ADICIONAIS DO USUÁRIO:
${chatInstructions.trim()}`;
    }

    prompt += `

O resultado deve ser um objeto tridimensional realista que mantém fielmente a silhueta e proporções do esboço original.`;

    console.log('Calling OpenAI API...');
    
    const response = await fetch('https://api.openai.com/v1/images/edits', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openAIApiKey}`,
      },
      body: (() => {
        const formData = new FormData();
        
        // Convert base64 to blob
        const byteCharacters = atob(base64Data);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: 'image/png' });
        
        formData.append('image', blob, 'sketch.png');
        formData.append('prompt', prompt);
        formData.append('n', '1');
        formData.append('size', '1024x1024');
        formData.append('response_format', 'b64_json');
        
        return formData;
      })(),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('OpenAI API error:', response.status, errorText);
      return new Response(
        JSON.stringify({ 
          error: 'Failed to generate object', 
          details: errorText 
        }),
        { 
          status: response.status, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    const result = await response.json();
    console.log('OpenAI response received');

    if (!result.data || !result.data[0] || !result.data[0].b64_json) {
      console.error('Invalid response format from OpenAI');
      return new Response(
        JSON.stringify({ error: 'Invalid response from OpenAI' }),
        { 
          status: 500, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    const imageBase64 = result.data[0].b64_json;
    const dataUrl = `data:image/png;base64,${imageBase64}`;

    console.log('Successfully generated object from sketch');

    return new Response(
      JSON.stringify({ image: dataUrl }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('Error in sketch-to-object function:', error);
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error', 
        details: error.message 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});