
import React from "react"
export default function AddInputValues({ textLabel, inputType, inputId, inputValue, onInputChange, min }) {
  return (
    <div>
      <label >{textLabel}:<br></br>
        <input type={inputType} id={inputId} value={inputValue} min={min} onChange={onInputChange} /><br></br><br></br>
      </label>
    </div>
  )
}

export function AddSelect({ inputId, inputValue, onInputChange, textLabel, options = [] }) {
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