
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { prompt, model_id, width, height, samples } = await req.json()
    
    const response = await fetch('https://modelslab.com/api/v6/images/text2img', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        key: Deno.env.get('MODELSLAB_API_KEY'),
        prompt: prompt || "professional avatar portrait",
        model_id: model_id || "realistic-vision-v13",
        width: width || 512,
        height: height || 512,
        samples: samples || 1,
        num_inference_steps: 30,
        guidance_scale: 7.5
      })
    })

    const result = await response.json()
    
    return new Response(
      JSON.stringify({ 
        success: true, 
        result,
        settings: { prompt, model_id, width, height, samples }
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
