import { Response } from "express";

// Expected failures thrown by services (and by `parse` for invalid input). The message is
// written for the user and is passed straight through; `sendError` maps `statusCode` to the HTTP status.
export class HttpError extends Error {
  constructor(public statusCode: number, message: string) {
    super(message);
    this.name = "HttpError";
  }
}

// Message for logging an unexpected (non-HttpError) error.
export const errorMessage = (err: unknown) => (err instanceof Error ? err.message : String(err));

// The controllers' catch: an HttpError passes its status and message through; anything else
// is logged with the controller name and becomes a generic 500 so internals never reach the client.
export const sendError = (res: Response, err: unknown, fn: string, message: string) => {
  if (err instanceof HttpError) {
    return res.status(err.statusCode).json({ message: err.message });
  }

  console.error(`${fn}: ${errorMessage(err)}`);
  return res.status(500).json({ message });
};
