/** Provider-neutral contracts for future AI integrations. */

export interface TextGenerationRequest {
  systemPrompt: string;
  userPrompt: string;
  temperature?: number;
  maxOutputTokens?: number;
}

export interface TextGenerationResponse {
  text: string;
  provider: string;
  model: string;
  usage?: {
    inputTokens?: number;
    outputTokens?: number;
  };
}

export interface AIProvider {
  readonly name: string;
  generateText(request: TextGenerationRequest): Promise<TextGenerationResponse>;
}

export class AIProviderError extends Error {
  constructor(
    message: string,
    readonly provider: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "AIProviderError";
  }
}
