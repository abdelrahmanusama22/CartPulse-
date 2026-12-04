import axios from 'axios';

export interface ApiErrorDetail {
  code: string;
  message: string;
  fields?: Record<string, string>;
  request_id: string;
}

export interface ApiErrorResponse {
  error: ApiErrorDetail;
}

export function extractErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const apiMessage = err.response?.data?.error?.message;
    if (typeof apiMessage === 'string' && apiMessage.trim().length > 0) {
      return apiMessage;
    }
    if (err.code === 'ECONNABORTED') {
      return 'The request timed out. Please make sure the Go API is running on localhost:8080.';
    }
    if (!err.response) {
      return 'Unable to reach the VAYRO API at http://localhost:8080. Start the backend with .\\scripts\\dev-up.ps1.';
    }
  }
  if (err instanceof Error) {
    return err.message;
  }
  return 'Something went wrong while loading data.';
}

export function extractFieldErrors(err: unknown): Record<string, string> {
  if (axios.isAxiosError(err)) {
    const fields = err.response?.data?.error?.fields;
    if (fields && typeof fields === 'object') {
      return fields as Record<string, string>;
    }
  }
  return {};
}
