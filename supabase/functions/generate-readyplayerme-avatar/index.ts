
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
    const { gender, bodyType, outfitGender } = await req.json()
    
    const response = await fetch('https://models.readyplayer.me/v1/avatars', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${Deno.env.get('READYPLAYERME_API_KEY')}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        data: {
          gender: gender || 'male',
          bodyType: bodyType || 'fullbody',
          outfitGender: outfitGender || 'masculine'
        }
      })
    })

    const result = await response.json()
    
    return new Response(
      JSON.stringify({ 
        success: true, 
        avatarUrl: result.data?.urls?.glb || result.data?.urls?.gltf,
        result,
        settings: { gender, bodyType, outfitGender }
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
