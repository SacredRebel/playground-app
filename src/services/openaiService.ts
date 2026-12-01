// OpenAI API service.
// The API key is provided by the user in Settings -> Connections and read
// from localStorage at call time. No secrets live in this codebase.
import { getOpenAIKey } from './apiKeys';

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export class OpenAIService {
  async sendMessage(messages: ChatMessage[]): Promise<string> {
    const apiKey = getOpenAIKey();
    if (!apiKey) {
      throw new Error('No OpenAI API key set. Add one in Settings -> Connections.');
    }
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: 'You are a helpful AI assistant for the Playground OS platform. Be concise and helpful.' },
          ...messages,
        ],
        max_tokens: 150,
        temperature: 0.7,
      }),
    });
    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.status}`);
    }
    const data = await response.json();
    return data.choices[0]?.message?.content || 'Sorry, I could not process your request.';
  }

  async transcribeAudio(audioBlob: Blob): Promise<string> {
    const apiKey = getOpenAIKey();
    if (!apiKey) {
      throw new Error('No OpenAI API key set. Add one in Settings -> Connections.');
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

export const openaiService = new OpenAIService();
