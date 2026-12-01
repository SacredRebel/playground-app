// OpenRouter API service.
// The API key is provided by the user in Settings -> Connections and read
// from localStorage at call time. No secrets live in this codebase.
import { getOpenRouterKey, getOpenAIKey } from './apiKeys';

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface ModelOption {
  id: string;
  name: string;
  description: string;
}

export const availableModels: ModelOption[] = [
  { id: 'openai/gpt-4o-mini', name: 'GPT-4o Mini', description: 'Fast and efficient' },
  { id: 'openai/gpt-4o', name: 'GPT-4o', description: 'Most capable OpenAI model' },
  { id: 'anthropic/claude-3.5-sonnet', name: 'Claude 3.5 Sonnet', description: "Anthropic's latest model" },
  { id: 'anthropic/claude-3-haiku', name: 'Claude 3 Haiku', description: 'Fast and affordable' },
  { id: 'meta-llama/llama-3.1-8b-instruct', name: 'Llama 3.1 8B', description: 'Open source model' },
  { id: 'meta-llama/llama-3.1-70b-instruct', name: 'Llama 3.1 70B', description: 'Larger Llama model' },
];

export class OpenRouterService {
  async sendMessage(messages: ChatMessage[], model: string = 'openai/gpt-4o-mini'): Promise<string> {
    const apiKey = getOpenRouterKey();
    if (!apiKey) {
      throw new Error('No OpenRouter API key set. Add one in Settings -> Connections.');
    }
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'HTTP-Referer': window.location.origin,
        'X-Title': 'Playground OS',
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: 'You are a helpful AI assistant for the Playground OS platform. Be concise and helpful.' },
          ...messages,
        ],
        max_tokens: 150,
        temperature: 0.7,
      }),
    });
    if (!response.ok) {
      throw new Error(`OpenRouter API error: ${response.status}`);
    }
    const data = await response.json();
    return data.choices[0]?.message?.content || 'Sorry, I could not process your request.';
  }

  async transcribeAudio(audioBlob: Blob): Promise<string> {
    // Whisper transcription requires an OpenAI key (OpenRouter keys do not
    // work against api.openai.com -- this was a latent bug in v1).
    const apiKey = getOpenAIKey();
    if (!apiKey) {
      throw new Error('No OpenAI API key set. Add one in Settings -> Connections to enable voice transcription.');
    }
    const formData = new FormData();
    formData.append('file', audioBlob, 'audio.webm');
    formData.append('model', 'whisper-1');
    const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}` },
      body: formData,
    });
    if (!response.ok) {
      throw new Error(`Transcription error: ${response.status}`);
    }
    const data = await response.json();
    return data.text || 'Could not transcribe audio.';
  }
}

export const openrouterService = new OpenRouterService();
