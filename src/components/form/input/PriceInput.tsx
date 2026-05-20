"use client";

import React, { useState, useEffect } from "react";
import Label from "../Label";

interface PriceInputProps {
  label?: string;
  value: number;
  onChange: (val: number) => void;
  placeholder?: string;
  error?: boolean;
  hint?: string;
  disabled?: boolean;
}

const PriceInput: React.FC<PriceInputProps> = ({
  label,
  value,
  onChange,
  placeholder = "0",
  error = false,
  hint,
  disabled = false,
}) => {
  const formatNumber = (num: number | string): string => {
    if (num === "" || num === undefined || num === null) return "";
    const valStr = num.toString().replace(/\D/g, "");
    if (!valStr) return "";
    return parseInt(valStr, 10).toLocaleString("id-ID");
  };

  const [displayValue, setDisplayValue] = useState<string>("");

  useEffect(() => {
    // Sync external value changes, but handle 0 as empty if the input is cleared
    if (value === 0 && displayValue === "") {
      return;
    }
    setDisplayValue(formatNumber(value));
  }, [value]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    const digits = raw.replace(/\D/g, "");
    if (digits === "") {
      setDisplayValue("");
      onChange(0);
      return;
    }
    const numericVal = parseInt(digits, 10);
    setDisplayValue(formatNumber(numericVal));
    onChange(numericVal);
  };

  return (
    <div className="w-full">
      {label && <Label>{label}</Label>}
      <div className="relative flex items-center">
        <span className="absolute left-4 text-sm text-gray-400 font-semibold select-none">Rp</span>
        <input
          type="text"
          disabled={disabled}
          placeholder={placeholder}
          value={displayValue}
          onChange={handleChange}
          className={`w-full rounded-xl border appearance-none pl-11 pr-4 py-2.5 text-sm outline-none transition dark:bg-gray-850 dark:text-white focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/10 ${
            error
              ? "border-error-500 text-error-850"
              : "border-gray-300 dark:border-gray-700 focus:border-brand-500 focus:ring-brand-500/15"
          } ${disabled ? "bg-gray-100 dark:bg-gray-800 text-gray-400" : "bg-white"}`}
        />
      </div>
      {hint && (
        <p className={`mt-1.5 text-xs ${error ? "text-error-500" : "text-gray-400"}`}>
          {hint}
        </p>
      )}
    </div>
  );
};

export default PriceInput;
