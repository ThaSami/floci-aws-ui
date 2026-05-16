export const DEFAULT_ENDPOINT = "http://localhost:4566";
export const DEFAULT_REGION = "us-east-1";

export const ENDPOINT_STORAGE_KEY = "floci-ui:endpoint";
export const REGION_STORAGE_KEY = "floci-ui:region";

export const PROXY_PATH = "/_floci/aws";
export const HEALTH_PATH = "/_floci/health";

export const REGIONS = [
  "us-east-1",
  "us-east-2",
  "us-west-1",
  "us-west-2",
  "eu-west-1",
  "eu-central-1",
  "eu-north-1",
  "ap-southeast-1",
  "ap-southeast-2",
  "ap-northeast-1",
  "ap-northeast-2",
  "ap-south-1",
  "sa-east-1",
  "ca-central-1",
] as const;

export type Region = (typeof REGIONS)[number] | (string & {});

export function readStored(key: string, fallback: string): string {
  if (typeof window === "undefined") return fallback;
  try {
    return window.localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

export function writeStored(key: string, value: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // ignore — quota or disabled storage
  }
}
