"use client";

import { useState, type KeyboardEvent } from "react";
import { Plus, Trash2 } from "lucide-react";

interface CodesInputProps {
    codes: string[];
    onChange: (codes: string[]) => void;
    disabled?: boolean;
}

export function CodesInput({
                               codes,
                               onChange,
                               disabled = false,
                           }: CodesInputProps) {
    const [inputValue, setInputValue] = useState("");
    const CODE_LENGTH = 5;
    const isCodeComplete = inputValue.length === CODE_LENGTH;

    function addCode() {
        const code = inputValue.trim();
        if (code.length !== CODE_LENGTH || disabled) return;

        const alreadyExists = codes.some(
            (existingCode) =>
                existingCode.trim().toLowerCase() === code.toLowerCase()
        );

        if (alreadyExists) {
            return;
        }

        onChange([...codes, code]);
        setInputValue("");
    }

    function handleKeyDown(
        event: KeyboardEvent<HTMLInputElement>
    ) {
        if (event.key === "Enter") {
            event.preventDefault();
            addCode();
        }
    }

    function removeCode(indexToRemove: number) {
        if (disabled) return;

        onChange(
            codes.filter((_, index) => index !== indexToRemove)
        );
    }

    return (
        <div className="space-y-[10px] font-[family-name:var(--font-poppins)]">
            <label
                htmlFor="device-code"
                className="block text-[16px] font-semibold leading-5 text-[#171721]"
            >
                Código
            </label>

            <div className="flex items-center gap-3 sm:gap-[25px]">
                <input
                    id="device-code"
                    type="text"
                    inputMode="numeric"
                    maxLength={CODE_LENGTH}
                    pattern="\d{5}"
                    value={inputValue}
                    onChange={(event) => setInputValue(event.target.value.replace(/\D/g, ""))}
                    onKeyDown={handleKeyDown}
                    disabled={disabled}
                    placeholder="Digite o código (5 números)"
                    className="h-[55px] min-w-0 flex-1 rounded-[13px] border border-[#272477] bg-[#f7f7fb] px-[24px] font-[family-name:var(--font-poppins)] text-[16px] text-[#171721] outline-none placeholder:text-[#999999] focus:ring-2 focus:ring-[#073780]/20 disabled:opacity-60"
                />

                <button
                    type="button"
                    onClick={addCode}
                    disabled={disabled || !isCodeComplete}
                    aria-label="Adicionar código"
                    className="flex h-[55px] w-[55px] shrink-0 cursor-pointer items-center justify-center rounded-[13px] bg-[#073780] text-white transition hover:bg-[#052b66] disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <Plus
                        className="h-[34px] w-[34px]"
                        strokeWidth={2.5}
                    />
                </button>
            </div>

            {codes.length > 0 && (
                <div className="mt-[18px] overflow-hidden rounded-[13px] border border-[#272477] bg-[#f7f7fb]">
                    {codes.map((code, index) => (
                        <div
                            key={`${code}-${index}`}
                            className={`flex min-h-[54px] items-center gap-4 px-6 ${
                                index > 0
                                    ? "border-t border-[#272477]"
                                    : ""
                            }`}
                        >
                            <span className="w-[18px] shrink-0 font-[family-name:var(--font-poppins)] text-[14px] text-[#999999]">
                                {index + 1}
                            </span>

                            <span className="min-w-0 flex-1 break-all font-[family-name:var(--font-poppins)] text-[16px] font-semibold text-[#171721]">
                                {code}
                            </span>

                            <button
                                type="button"
                                onClick={() => removeCode(index)}
                                disabled={disabled}
                                aria-label={`Remover código ${code} da lista`}
                                className="flex h-8 w-8 shrink-0 items-center cursor-pointer disabled:cursor-not-allowed justify-center rounded-md text-[#252525] transition hover:bg-gray-200 disabled:opacity-50"
                            >
                                <Trash2
                                    className="h-[19px] w-[19px]"
                                    strokeWidth={2.7}
                                />
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
