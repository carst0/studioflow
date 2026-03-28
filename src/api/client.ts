import { getApiBaseUrl } from "@/config/getApiBaseUrl";
import { APP_CONFIG } from "@/config/app";
import { createApiClient, ApiClientError } from "./coreClient";

const { api, configureApiAuth } = createApiClient({
  baseUrl: getApiBaseUrl(),
  timeoutMs: APP_CONFIG.api.timeout,
});

export { api, configureApiAuth, ApiClientError };
