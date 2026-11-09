interface SubmitButtonProps {
  label: string;
  loadingLabel: string;
  isLoading: boolean;
  className?: string;
}

// Primary submit button that shows a small spinner and loadingLabel while isLoading.
export default function SubmitButton({ label, loadingLabel, isLoading, className }: SubmitButtonProps) {
  return (
    <button type="submit" className={`btn btn-primary ${className ?? ""}`} disabled={isLoading}>
      {isLoading ? (
        <>
          <span className="spinner-border spinner-border-sm me-2" />
          {loadingLabel}
        </>
      ) : (
        label
      )}
    </button>
  );
}
