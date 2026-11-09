// Expected failures thrown by services. The message is written for the user and
// is passed straight through; controllers map `statusCode` to the HTTP status.
export class HttpError extends Error {
  constructor(public statusCode: number, message: string) {
    super(message);
    this.name = "HttpError";
  }
}

// Message for logging an unexpected (non-HttpError) error.
export const errorMessage = (err: unknown) => (err instanceof Error ? err.message : String(err));
