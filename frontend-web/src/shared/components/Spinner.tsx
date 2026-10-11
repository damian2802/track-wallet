interface SpinnerProps {
  className?: string;
}

// The caller places it, e.g. className="d-flex justify-content-center py-4".
export default function Spinner({ className }: SpinnerProps) {
  return (
    <div className={className}>
      <div className="spinner-border text-primary" role="status">
        <span className="visually-hidden">Loading...</span>
      </div>
    </div>
  );
}
