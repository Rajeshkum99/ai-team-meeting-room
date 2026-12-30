import { GoogleGenAI } from '@google/genai';
import type { AgentConfig } from '../config/agents';

export type GeminiModelId = 'gemini-helium' | 'gemini-3.5-flash-lite';

export interface GeminiStreamOptions {
  apiKey: string;
  model: GeminiModelId;
  agent: AgentConfig;
  userMessage: string;
  previousInteractionId?: string;
  signal: AbortSignal;
  onDelta: (chunk: string) => void;
}

export interface GeminiStreamResult {
  text: string;
  interactionId?: string;
}

/**
 * Streams a live response from the Gemini Interactions API (@google/genai).
 * Re-specifies system_instruction every turn as required by Interactions API.
 */
export async function streamGeminiReply({
  apiKey,
  model,
  agent,
  userMessage,
  previousInteractionId,
  signal,
  onDelta,
}: GeminiStreamOptions): Promise<GeminiStreamResult> {
  const ai = new GoogleGenAI({ apiKey });

  const stream = await ai.interactions.create({
    model,
    input: userMessage,
    system_instruction: agent.systemPrompt,
    ...(previousInteractionId ? { previous_interaction_id: previousInteractionId } : {}),
    generation_config: {
      max_output_tokens: 220,
    },
    stream: true,
  });

  let fullText = '';
  let interactionId: string | undefined;

  for await (const event of stream) {
    if (signal.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    if (event.event_type === 'interaction.created') {
      const id = (event as { interaction?: { id?: string } }).interaction?.id;
      if (id) interactionId = id;
    } else if (event.event_type === 'step.delta') {
      const delta = (event as { delta?: { type?: string; text?: string } }).delta;
      if (delta?.type === 'text' && delta.text) {
        fullText += delta.text;
        onDelta(delta.text);
      }
    } else if (event.event_type === 'interaction.completed') {
      const id = (event as { interaction?: { id?: string } }).interaction?.id;
      if (id) interactionId = id;
    }
  }

  return { text: fullText.trim(), interactionId };
}
