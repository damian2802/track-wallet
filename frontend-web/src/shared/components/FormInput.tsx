import type { HTMLInputTypeAttribute } from "react";

interface FormInputProps {
  id: string;
  label: string;
  type: HTMLInputTypeAttribute;
  value: string;
  placeholder?: string;
  autoComplete?: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}

// A labelled, required Bootstrap text input. The caller places it (e.g. wraps it in mb-3).
export default function FormInput({
  id, label, type, value, placeholder, autoComplete, disabled, onChange,
}: FormInputProps) {
  return (
    <>
      <label htmlFor={id} className="form-label">{label}</label>
      <input
        id={id}
        type={type}
        className="form-control"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
        disabled={disabled}
        autoComplete={autoComplete}
      />
    </>
  );
}
