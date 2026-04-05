const { GoogleGenAI }=require("@google/genai");

let retryAfterTimestamp = 0;

function getConfiguredApiKeys() {
  const candidates = [
    {
      label: "GEMINI_API_KEY",
      value: process.env.GEMINI_API_KEY?.trim(),
    },
    {
      label: "GOOGLE_API_KEY",
      value: process.env.GOOGLE_API_KEY?.trim(),
    },
  ];

  return candidates.filter(
    (candidate, index, allCandidates) =>
      candidate.value &&
      allCandidates.findIndex((item) => item.value === candidate.value) === index
  );
}

function normalizeErrorPayload(error) {
  if (error?.error && typeof error.error === "object") {
    return error.error;
  }

  const rawMessage = error?.message;

  if (typeof rawMessage === "string") {
    try {
      const parsed = JSON.parse(rawMessage);
      if (parsed?.error && typeof parsed.error === "object") {
        return parsed.error;
      }
    } catch (_) {
      return null;
    }
  }

  return null;
}

function extractRetryDelayMs(error) {
  const payload = normalizeErrorPayload(error);
  const retryInfo = payload?.details?.find(
    (detail) => detail?.["@type"] === "type.googleapis.com/google.rpc.RetryInfo"
  );

  const retryDelay = retryInfo?.retryDelay;

  if (!retryDelay || typeof retryDelay !== "string") {
    return null;
  }

  const seconds = Number.parseFloat(retryDelay.replace("s", ""));

  if (Number.isNaN(seconds)) {
    return null;
  }

  return Math.ceil(seconds * 1000);
}

function formatWaitTime(ms) {
  const totalSeconds = Math.max(1, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  }

  return `${totalSeconds}s`;
}

function buildFriendlyError(error) {
  const payload = normalizeErrorPayload(error);
  const status = payload?.status;
  const code = payload?.code;
  const retryDelayMs = extractRetryDelayMs(error);

  if (code === 429 || status === "RESOURCE_EXHAUSTED") {
    if (retryDelayMs) {
      retryAfterTimestamp = Date.now() + retryDelayMs;
      return `Gemini quota is exhausted right now. Please wait about ${formatWaitTime(retryDelayMs)} and try again.`;
    }

    return "Gemini quota is exhausted right now. Please try again later or use a different API key/project.";
  }

  return error?.message || payload?.message || "Failed to generate AI response.";
}

function isInvalidApiKeyError(error) {
  const payload = normalizeErrorPayload(error);
  const status = payload?.status;
  const reason = payload?.details?.find(
    (detail) => detail?.["@type"] === "type.googleapis.com/google.rpc.ErrorInfo"
  )?.reason;

  return status === "INVALID_ARGUMENT" && reason === "API_KEY_INVALID";
}

async function generateResponse(storeMessage) {
  const apiKeys = getConfiguredApiKeys();

  if (!apiKeys.length) {
    throw new Error("Missing Gemini API key. Set GEMINI_API_KEY or GOOGLE_API_KEY in Backend/.env.");
  }

  if (Date.now() < retryAfterTimestamp) {
    const remainingMs = retryAfterTimestamp - Date.now();
    throw new Error(
      `Gemini quota is temporarily exhausted. Try again in about ${formatWaitTime(remainingMs)}.`
    );
  }

  for (const apiKey of apiKeys) {
    try {
      const ai = new GoogleGenAI({ apiKey: apiKey.value });
      const response = await ai.models.generateContent({
        model: "gemini-2.0-flash",
        contents:storeMessage,
        config: {
          maxOutputTokens: 400,
        },
      });
      console.log(`Gemini response generated using ${apiKey.label}.`);
      return response.text;
    } catch (error) {
      if (isInvalidApiKeyError(error)) {
        console.warn(`${apiKey.label} is invalid. Trying the next configured API key.`);
        continue;
      }

      throw new Error(buildFriendlyError(error));
    }
  }

  throw new Error(
    "All configured Gemini API keys are invalid. Update Backend/.env with a valid key and restart the backend server."
  );
}



module.exports={generateResponse}
