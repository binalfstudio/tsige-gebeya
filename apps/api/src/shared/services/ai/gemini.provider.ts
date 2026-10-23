// =============================================================
// Google Gemini AI Provider
// Uses the @google/generative-ai SDK.
// Supports text and multimodal (text + images) input.
// Always requests JSON output and validates with Zod.
// =============================================================

import { GoogleGenerativeAI, Part, HarmCategory, HarmBlockThreshold } from '@google/generative-ai'
import { ZodSchema } from 'zod'
import { config } from '@/config'
import { AIProvider, AIGenerateOptions, AIProviderResult } from './ai.interface'
import { ServiceUnavailableError, ValidationError } from '@/shared/utils/errors'
import { logger } from '@/shared/utils/logger'

export class GeminiProvider implements AIProvider {
  readonly name = 'gemini'
  readonly model: string

  private readonly client: GoogleGenerativeAI

  constructor() {
    this.client = new GoogleGenerativeAI(config.AI_API_KEY)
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

    const generativeModel = this.client.getGenerativeModel({
      model: this.model,
      systemInstruction: systemPrompt,
      generationConfig: {
        temperature,
        maxOutputTokens: maxTokens,
        responseMimeType: 'application/json',
      },
      safetySettings: [
        {
          category: HarmCategory.HARM_CATEGORY_HARASSMENT,
          threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
        },
        {
          category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
          threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
        },
        {
          category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
          threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
        },
        {
          category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
          threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
        },
      ],
    })

    // Build parts — text first, then optional images
    const parts: Part[] = [{ text: userPrompt }]

    if (images && images.length > 0) {
      for (const imageBuffer of images) {
        parts.push({
          inlineData: {
            mimeType: 'image/jpeg',
            data: imageBuffer.toString('base64'),
          },
        })
      }
    }

    let rawText: string
    let promptTokens = 0
    let completionTokens = 0
    let totalTokens = 0

    try {
      const result = await generativeModel.generateContent({ contents: [{ role: 'user', parts }] })
      const response = result.response

      rawText = response.text()

      // Token usage
      const usage = response.usageMetadata
      promptTokens = usage?.promptTokenCount ?? 0
      completionTokens = usage?.candidatesTokenCount ?? 0
      totalTokens = usage?.totalTokenCount ?? 0
    } catch (err) {
      const durationMs = Date.now() - startedAt
      logger.error({ err, model: this.model, durationMs }, 'Gemini API call failed')
      throw new ServiceUnavailableError(
        'The AI service is temporarily unavailable. Please try again.',
        'AI_SERVICE_UNAVAILABLE',
      )
    }

    const durationMs = Date.now() - startedAt

    // Parse and validate the JSON response
    const data = this.parseAndValidate<T>(rawText, schema)

    return { data, promptTokens, completionTokens, totalTokens, durationMs, model: this.model }
  }

  private parseAndValidate<T>(rawText: string, schema: ZodSchema<T>): T {
    let parsed: unknown
    try {
      // Gemini sometimes wraps JSON in markdown code fences — strip them
      const cleaned = rawText
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```\s*$/, '')
        .trim()
      parsed = JSON.parse(cleaned)
    } catch {
      logger.error({ rawText: rawText.slice(0, 500) }, 'Gemini response is not valid JSON')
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
        'Gemini response failed Zod schema validation',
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
