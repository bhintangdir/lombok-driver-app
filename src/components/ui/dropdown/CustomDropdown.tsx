"use client";

import React, { useState, useRef, useEffect } from "react";
import { ChevronDown, CreditCard, Check } from "lucide-react";

interface DropdownOption {
  id: string;
  name: string;
}

interface CustomDropdownProps {
  options: DropdownOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  appThemeColor?: string; // "preset_green" | "preset_blue" | "preset_orange" | "preset_purple"
}

export default function CustomDropdown({
  options,
  value,
  onChange,
  placeholder = "Pilih opsi...",
  appThemeColor = "preset_green",
}: CustomDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.id === value);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Theme styling helpers based on active global dynamic preset
  const getActiveTextClass = () => {
    if (appThemeColor === "preset_blue") return "text-blue-600 dark:text-blue-400";
    if (appThemeColor === "preset_orange") return "text-orange-500 dark:text-orange-400";
    if (appThemeColor === "preset_purple") return "text-purple-600 dark:text-purple-400";
    return "text-brand-600 dark:text-brand-400"; // default green
  };

  const getHoverBgClass = () => {
    if (appThemeColor === "preset_blue") return "hover:bg-blue-50 dark:hover:bg-blue-950/20";
    if (appThemeColor === "preset_orange") return "hover:bg-orange-50 dark:hover:bg-orange-950/20";
    if (appThemeColor === "preset_purple") return "hover:bg-purple-50 dark:hover:bg-purple-950/20";
    return "hover:bg-brand-50 dark:hover:bg-brand-950/20"; // default green
  };

  const getFocusBorderClass = () => {
    if (appThemeColor === "preset_blue") return "focus:border-blue-500 border-blue-500 ring-2 ring-blue-500/10";
    if (appThemeColor === "preset_orange") return "focus:border-orange-500 border-orange-500 ring-2 ring-orange-500/10";
    if (appThemeColor === "preset_purple") return "focus:border-purple-500 border-purple-500 ring-2 ring-purple-500/10";
    return "focus:border-brand-500 border-brand-500 ring-2 ring-brand-500/10"; // default green
  };

  const getActiveItemBgClass = () => {
    if (appThemeColor === "preset_blue") return "bg-blue-500/10 text-blue-700 dark:text-blue-400 font-bold";
    if (appThemeColor === "preset_orange") return "bg-orange-500/10 text-orange-700 dark:text-orange-400 font-bold";
    if (appThemeColor === "preset_purple") return "bg-purple-500/10 text-purple-700 dark:text-purple-400 font-bold";
    return "bg-brand-500/10 text-brand-700 dark:text-brand-400 font-bold"; // default green
  };

  return (
    <div ref={dropdownRef} className="relative w-full">
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`h-11 w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-850 px-4 py-2.5 text-sm outline-none transition shadow-sm flex items-center justify-between text-gray-800 dark:text-white cursor-pointer ${
          isOpen ? getFocusBorderClass() : "hover:border-gray-400 dark:hover:border-gray-600"
        }`}
      >
        <div className="flex items-center min-w-0">
          <CreditCard className="w-4 h-4 text-gray-400 mr-2.5 flex-shrink-0" />
          <span className="truncate">
            {selectedOption ? selectedOption.name : placeholder}
          </span>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-gray-400 transition-transform duration-200 flex-shrink-0 ml-2 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {/* Floating Options Menu */}
      {isOpen && (
        <div className="absolute left-0 mt-2 w-full rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-xl z-50 overflow-hidden animate-zoom-in py-1">
          {options.length === 0 ? (
            <div className="px-4 py-3 text-center text-xs text-gray-400">
              Tidak ada opsi pilihan aktif.
            </div>
          ) : (
            <div className="max-h-60 overflow-y-auto no-scrollbar">
              {options.map((option) => {
                const isActive = option.id === value;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => {
                      onChange(option.id);
                      setIsOpen(false);
                    }}
                    className={`w-full px-4 py-3 text-sm text-left transition flex items-center justify-between cursor-pointer ${
                      isActive ? getActiveItemBgClass() : `text-gray-700 dark:text-gray-300 ${getHoverBgClass()}`
                    }`}
                  >
                    <span className="truncate">{option.name}</span>
                    {isActive && <Check className={`w-4 h-4 ${getActiveTextClass()}`} />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
