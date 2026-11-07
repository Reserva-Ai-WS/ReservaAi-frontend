"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";

interface RemoveDeviceCodeInputProps {
    codes: string[];
    onChange: (codes: string[]) => void;
    disabled?: boolean;
}

export function RemoveDeviceCodeInput({
                                          codes,
                                          onChange,
                                          disabled = false,
                                      }: RemoveDeviceCodeInputProps) {
    const [code, setCode] = useState("");
    const CODE_LENGTH = 5;
    const isCodeComplete = code.length === CODE_LENGTH;

    function addCode() {
        const normalizedCode = code.trim();
        if (code.length !== CODE_LENGTH || disabled) return;

        const alreadyExists = codes.some(
            (item) =>
                item.toLowerCase() === normalizedCode.toLowerCase()
        );

        if (alreadyExists) {
            return;
        }

        onChange([...codes, normalizedCode]);
        setCode("");
    }

    function removeCode(codeToRemove: string) {
        if (disabled) return;

        onChange(codes.filter((item) => item !== codeToRemove));
    }

    return (
        <div className="space-y-[7px] font-[family-name:var(--font-poppins)]">
            <label
                htmlFor="remove-device-code"
                className="block text-[16px] font-semibold leading-5 text-[#151520]"
            >
                Código
            </label>

            <div className="flex items-center gap-6">
                <input
                    id="remove-device-code"
                    type="text"
                    inputMode="numeric"
                    maxLength={CODE_LENGTH}
                    pattern="\d{5}"
                    value={code}
                    disabled={disabled}
                    onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
                    onKeyDown={(event) => {
                        if (event.key === "Enter") {
                            event.preventDefault();
                            addCode();
                        }
                    }}
                    placeholder="Digite o código"
                    className="h-[55px] min-w-0 flex-1 rounded-[13px] border border-[#272477] bg-[#f7f7fb] px-[23px] text-[16px] text-[#151520] outline-none placeholder:text-[#999999] focus:ring-2 focus:ring-[#073780]/20 disabled:cursor-not-allowed disabled:opacity-60"
                />

                <button
                    type="button"
                    onClick={addCode}
                    disabled={disabled || !isCodeComplete}
                    aria-label="Adicionar código"
                    className="flex h-[55px] w-[55px] shrink-0 cursor-pointer items-center justify-center rounded-[13px] bg-[#003078] text-white transition hover:bg-[#052b66] disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <Plus size={32} strokeWidth={2.5} />
                </button>
            </div>

            {codes.length > 0 && (
                <div className="overflow-hidden rounded-[13px] border border-[#272477] bg-[#f7f7fb]">
                    {codes.map((item, index) => (
                        <div
                            key={item}
                            className={`flex min-h-[54px] items-center gap-4 px-[23px] ${
                                index !== codes.length - 1
                                    ? "border-b border-[#7775a8]"
                                    : ""
                            }`}
                        >
                            <span className="w-[34px] shrink-0 text-[14px] text-[#999999]">
                                {index + 1}
                            </span>

                            <span className="min-w-0 flex-1 break-all text-[16px] font-semibold text-[#151520]">
                                {item}
                            </span>

                            <button
                                type="button"
                                onClick={() => removeCode(item)}
                                disabled={disabled}
                                aria-label={`Remover código ${item}`}
                                className="shrink-0 text-[#252525] cursor-pointer transition hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                <Trash2
                                    size={20}
                                    strokeWidth={2.5}
                                />
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}