import axios from "axios";

// The backend returns errors as { message }. Use it when present, otherwise the fallback.
export const getErrorMessage = (err: unknown, fallback: string) =>
  axios.isAxiosError<{ message?: string }>(err)
    ? (err.response?.data?.message ?? fallback)
    : fallback;
