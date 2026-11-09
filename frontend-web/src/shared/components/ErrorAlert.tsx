interface ErrorAlertProps {
  message: string;
  className?: string;
}

// Red Bootstrap alert; renders nothing when there's no message.
export default function ErrorAlert({ message, className }: ErrorAlertProps) {
  if (!message) return null;

  return (
    <div className={`alert alert-danger ${className ?? ""}`} role="alert">
      {message}
    </div>
  );
}
