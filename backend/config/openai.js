const OpenAI = require("openai");

let openaiClient = null;

function getOpenAIClient() {
  if (!process.env.GROQ_API_KEY) {
    throw new Error("GROQ_API_KEY chưa được cấu hình.");
  }

  if (!openaiClient) {
    openaiClient = new OpenAI({
      apiKey: process.env.GROQ_API_KEY,
      baseURL: "https://api.groq.com/openai/v1",
      timeout: 60000,
      maxRetries: 2,
    });
  }

  return openaiClient;
}

module.exports = getOpenAIClient;