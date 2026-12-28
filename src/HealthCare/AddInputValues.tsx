
import type {
  ChangeEventHandler,
  HTMLInputTypeAttribute,
} from "react";

interface AddInputValuesProps {
  textLabel: string;
  inputType: HTMLInputTypeAttribute;
  inputId: string;
  inputValue: string;
  onInputChange: ChangeEventHandler<HTMLInputElement>;
  min?: string | number;
}

interface AddSelectProps {
  inputId: string;
  inputValue: string;
  onInputChange: ChangeEventHandler<HTMLSelectElement>;
  textLabel: string;
  options?: Array<{ value: string; label: string }>;
}

export default function AddInputValues({
  textLabel,
  inputType,
  inputId,
  inputValue,
  onInputChange,
  min,
}: AddInputValuesProps) {
  return (
    <div>
      <label >{textLabel}:<br></br>
        <input type={inputType} id={inputId} value={inputValue} min={min} onChange={onInputChange} /><br></br><br></br>
      </label>
    </div>
  )
}

export function AddSelect({
  inputId,
  inputValue,
  onInputChange,
  textLabel,
  options = [],
}: AddSelectProps) {
  return (
    <div>
      <label style={{ textAlign: "right" }}>{textLabel}:<br></br>
        <select id={inputId} value={inputValue} onChange={onInputChange}>
          <option value="">Select an option</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
      </label>
    </div>
  )
}