import { AppConfig } from "../config.js";

export async function checkModelHealth(appConfig: AppConfig) {
  const modelsUrl = new URL("models", appConfig.OLLAMA_BASE_URL.endsWith("/") ? appConfig.OLLAMA_BASE_URL : `${appConfig.OLLAMA_BASE_URL}/`);

  try {
    const response = await fetch(modelsUrl, {
      headers: {
        Authorization: "Bearer ollama-local"
      }
    });

    if (!response.ok) {
      return {
        status: "degraded" as const,
        connected: false,
        modelAvailable: false
      };
    }

    const data = (await response.json()) as { data?: Array<{ id?: string }> };
    const modelAvailable = Boolean(data.data?.some((entry) => entry.id === appConfig.OLLAMA_MODEL));

    return {
      status: modelAvailable ? ("ok" as const) : ("degraded" as const),
      connected: true,
      modelAvailable
    };
  } catch {
    return {
      status: "down" as const,
      connected: false,
      modelAvailable: false
    };
  }
}
