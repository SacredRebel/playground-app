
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
    const { prompt, width, height, steps } = await req.json()
    
    const response = await fetch('https://api.thehive.ai/api/v2/generation/image', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${Deno.env.get('HIVE_API_TOKEN')}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt: prompt || "professional avatar portrait",
        width: width || 512,
        height: height || 512,
        steps: steps || 30
      })
    })

    const result = await response.json()
    
    return new Response(
      JSON.stringify({ 
        success: true, 
        result,
        settings: { prompt, width, height, steps }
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
