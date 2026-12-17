import { createFileRoute } from '@tanstack/react-router'

const MAX_SPEECH_LENGTH = 1000

export const Route = createFileRoute('/api/speak-mnemonic')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body: unknown = await request.json()
        if (
          typeof body !== 'object' ||
          body === null ||
          !('text' in body) ||
          typeof body.text !== 'string'
        ) {
          return Response.json({ error: 'A text string is required' }, { status: 400 })
        }

        const text = body.text.trim()
        if (!text || text.length > MAX_SPEECH_LENGTH) {
          return Response.json(
            { error: `Text must be between 1 and ${MAX_SPEECH_LENGTH} characters` },
            { status: 400 },
          )
        }

        const apiKey = process.env.ELEVENLABS_API_KEY
        const voiceId = process.env.ELEVENLABS_VOICE_ID
        if (!apiKey || !voiceId) {
          return Response.json({ error: 'Voice tutoring is not configured' }, { status: 503 })
        }

        const response = await fetch(
          `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}/stream?output_format=mp3_44100_128`,
          {
            method: 'POST',
            headers: {
              Accept: 'audio/mpeg',
              'Content-Type': 'application/json',
              'xi-api-key': apiKey,
            },
            body: JSON.stringify({
              text,
              model_id: 'eleven_multilingual_v2',
            }),
          },
        )

        if (!response.ok) {
          return Response.json(
            { error: 'Voice tutoring provider could not generate audio' },
            { status: 502 },
          )
        }

        return new Response(response.body, {
          headers: {
            'Cache-Control': 'no-store',
            'Content-Type': 'audio/mpeg',
          },
        })
      },
    },
  },
})
