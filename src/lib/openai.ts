import OpenAI from "openai";

export function getOpenAIClient() {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error(
      "OPENAI_API_KEY não configurada. Gere uma chave em platform.openai.com e adicione no .env.local.",
    );
  }

  return new OpenAI({ apiKey });
}
