// =============================================================
// OpenAI Provider
// Uses the openai npm SDK with JSON mode.
// Drop-in replacement for the Gemini provider.
// Set AI_PROVIDER=openai and AI_MODEL=gpt-4o in .env to use.
// =============================================================

import OpenAI from 'openai'
import { ZodSchema } from 'zod'
import { config } from '@/config'
import { AIProvider, AIGenerateOptions, AIProviderResult } from './ai.interface'
import { ServiceUnavailableError, ValidationError } from '@/shared/utils/errors'
import { logger } from '@/shared/utils/logger'

export class OpenAIProvider implements AIProvider {
  readonly name = 'openai'
  readonly model: string

  private readonly client: OpenAI

  constructor() {
    this.client = new OpenAI({ apiKey: config.AI_API_KEY })
    this.model = config.AI_MODEL
  }

  async generateStructuredOutput<T>(
    options: AIGenerateOptions<T>,
  ): Promise<AIProviderResult<T>> {
    const {
      systemPrompt,
      userPrompt,
      schema,
      images,
      temperature = 0.3,
      maxTokens = 4096,
    } = options

    const startedAt = Date.now()

    // Build the user message content
    type ContentPart =
      | { type: 'text'; text: string }
      | { type: 'image_url'; image_url: { url: string; detail: 'auto' } }

    const content: ContentPart[] = [{ type: 'text', text: userPrompt }]

    if (images && images.length > 0) {
      for (const imageBuffer of images) {
        content.push({
          type: 'image_url',
          image_url: {
            url: `data:image/jpeg;base64,${imageBuffer.toString('base64')}`,
            detail: 'auto',
          },
        })
      }
    }

    let rawText: string
    let promptTokens = 0
    let completionTokens = 0
    let totalTokens = 0

    try {
      const completion = await this.client.chat.completions.create({
        model: this.model,
        temperature,
        max_tokens: maxTokens,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content },
        ],
      })

      rawText = completion.choices[0]?.message?.content ?? ''
      promptTokens = completion.usage?.prompt_tokens ?? 0
      completionTokens = completion.usage?.completion_tokens ?? 0
      totalTokens = completion.usage?.total_tokens ?? 0
    } catch (err) {
      const durationMs = Date.now() - startedAt
      logger.error({ err, model: this.model, durationMs }, 'OpenAI API call failed')
      throw new ServiceUnavailableError(
        'The AI service is temporarily unavailable. Please try again.',
        'AI_SERVICE_UNAVAILABLE',
      )
    }

    const durationMs = Date.now() - startedAt
    const data = this.parseAndValidate<T>(rawText, schema)

    return { data, promptTokens, completionTokens, totalTokens, durationMs, model: this.model }
  }

  private parseAndValidate<T>(rawText: string, schema: ZodSchema<T>): T {
    let parsed: unknown
    try {
      parsed = JSON.parse(rawText)
    } catch {
      logger.error({ rawText: rawText.slice(0, 500) }, 'OpenAI response is not valid JSON')
      throw new ValidationError(
        'The AI returned an invalid response. Please try again.',
        undefined,
        'AI_INVALID_RESPONSE',
      )
    }

    const result = schema.safeParse(parsed)
    if (!result.success) {
      logger.error(
        { issues: result.error.issues, rawText: rawText.slice(0, 500) },
        'OpenAI response failed Zod schema validation',
      )
      throw new ValidationError(
        'The AI response did not match the expected format.',
        result.error.issues,
        'AI_INVALID_RESPONSE',
      )
    }

    return result.data
  }
}
