"use client";

import { Check, ChevronDown, Globe } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { twMerge } from "tailwind-merge";

const LANGUAGES = [
  { code: "en", label: "English", flag: "🇬🇧" },
  { code: "fr", label: "Francais", flag: "🇫🇷" },
  { code: "ar", label: "العربية", flag: "🇲🇦" },
];

interface LanguageSwitcherProps {
  isCollapsed?: boolean;
}

export function LanguageSwitcher({ isCollapsed }: LanguageSwitcherProps) {
  const { i18n } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const currentLang =
    LANGUAGES.find((lang) => lang.code === i18n.language) || LANGUAGES[0];

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const changeLanguage = (code: string) => {
    i18n.changeLanguage(code);
    setIsOpen(false);
  };

  const renderCollapsed = () => (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-9 h-9 shrink-0 rounded-lg text-slate-500 hover:text-[#1D546D] hover:bg-slate-200/60 flex items-center justify-center transition-colors"
        title={currentLang.label}
      >
        <Globe className="w-5 h-5" />
      </button>
      {isOpen && (
        <div className="absolute start-full ms-3 bottom-0 w-40 bg-white border border-slate-200 rounded-xl shadow-lg z-50 overflow-hidden py-1">
          {LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              onClick={() => changeLanguage(lang.code)}
              className="w-full px-3 py-2 text-start text-sm flex items-center gap-3 hover:bg-slate-50 transition-colors"
            >
              <span className="text-lg">{lang.flag}</span>
              <span
                className={twMerge(
                  "flex-1 text-slate-700",
                  currentLang.code === lang.code
                    ? "font-semibold text-[#1D546D]"
                    : "",
                )}
              >
                {lang.label}
              </span>
              {currentLang.code === lang.code && (
                <Check className="w-4 h-4 text-[#1D546D]" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  const renderExpanded = () => (
    <div className="relative w-full">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-3 py-2 hover:bg-slate-200/60 rounded-lg transition-colors text-slate-600 hover:text-[#1D546D] group"
      >
        <div className="flex items-center gap-2.5">
          <Globe className="w-4 h-4 text-slate-400 group-hover:text-[#1D546D]" />
          <span className="text-[13px] font-medium">
            {currentLang.flag} {currentLang.label}
          </span>
        </div>
        <ChevronDown
          className={twMerge(
            "w-4 h-4 text-slate-400 transition-transform duration-200",
            isOpen && "rotate-180",
          )}
        />
      </button>
      {isOpen && (
        <div className="absolute bottom-full start-0 mb-1 w-full bg-white border border-slate-200 rounded-xl shadow-lg z-50 overflow-hidden py-1">
          {LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              onClick={() => changeLanguage(lang.code)}
              className="w-full px-3 py-2 text-start text-sm flex items-center gap-3 hover:bg-slate-50 transition-colors"
            >
              <span className="text-lg">{lang.flag}</span>
              <span
                className={twMerge(
                  "flex-1 text-slate-700",
                  currentLang.code === lang.code
                    ? "font-semibold text-[#1D546D]"
                    : "",
                )}
              >
                {lang.label}
              </span>
              {currentLang.code === lang.code && (
                <Check className="w-4 h-4 text-[#1D546D]" />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="w-full" ref={dropdownRef}>
      <div className="md:hidden w-full">{renderExpanded()}</div>
      <div className="hidden md:block w-full">{isCollapsed ? renderCollapsed() : renderExpanded()}</div>
    </div>
  );
}
