import { createFileRoute } from '@tanstack/react-router'
import Anthropic from '@anthropic-ai/sdk'

const anthropic = new Anthropic()

export const Route = createFileRoute('/api/generate-mnemonic')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { input, type } = await request.json()

        if (!input || !type) {
          return Response.json({ error: 'Missing input or type' }, { status: 400 })
        }

        const prompts: Record<string, string> = {
          acronym: `Create 3 creative, memorable mnemonic sentences for the acronym "${input.toUpperCase()}". Each word of the sentence must start with the corresponding letter of the acronym. Format your response as a JSON array of strings, each string being one mnemonic sentence. Return ONLY the JSON array, no other text.`,
          spell: `Create 3 creative, memorable mnemonic sentences to help remember how to spell the word "${input}". Each word in the sentence should start with the corresponding letter of "${input.toUpperCase()}". Format your response as a JSON array of strings. Return ONLY the JSON array, no other text.`,
          sequence: `Create 3 vivid, memorable mnemonic stories or sentences to help remember this sequence of items: ${input}. Make them visual, absurd, or funny to maximize memorability. Format your response as a JSON array of strings. Return ONLY the JSON array, no other text.`,
        }

        const message = await anthropic.messages.create({
          model: 'claude-haiku-4-5',
          max_tokens: 512,
          messages: [{ role: 'user', content: prompts[type] }],
        })

        const text = message.content[0].type === 'text' ? message.content[0].text : ''

        let mnemonics: string[] = []
        try {
          mnemonics = JSON.parse(text.trim())
        } catch {
          mnemonics = [text]
        }

        return Response.json({ mnemonics })
      },
    },
  },
})
