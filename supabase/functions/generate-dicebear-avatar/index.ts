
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
    const { style, seed, options } = await req.json()
    
    const params = new URLSearchParams({
      seed: seed || Math.random().toString(36).substring(7),
      ...options
    })
    
    const diceBearUrl = `https://api.dicebear.com/7.x/${style || 'avataaars'}/svg?${params}`
    
    const response = await fetch(diceBearUrl)
    const svgContent = await response.text()
    
    return new Response(
      JSON.stringify({ 
        success: true, 
        avatarData: svgContent,
        type: 'svg',
        settings: { style, seed, options }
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
