"use client";

import React, { useState, useEffect } from "react";
import { NumericFormat, NumericFormatProps } from "react-number-format";
import { Input } from "@/components/ui/input";

export interface CurrencyInputProps extends Omit<NumericFormatProps, "customInput"> {
  name?: string;
  decimals?: boolean;
}

export const CurrencyInput = React.forwardRef<HTMLInputElement, CurrencyInputProps>(
  ({ className, name, decimals = false, onValueChange, value, defaultValue, onChange, ...props }, ref) => {
    const [hiddenValue, setHiddenValue] = useState<string | number | null | undefined>(value !== undefined ? value : defaultValue);
    
    // Update hidden value when controlled value changes externally
    useEffect(() => {
      if (value !== undefined) {
        setHiddenValue(value);
      }
    }, [value]);

    // Simple heuristic: if className contains standard Shadcn classes or no specific custom bg, we might use Input.
    // However, the easiest is to just use 'input' for native inputs with tailwind classes (like in the app)
    // and Input from Shadcn if needed. In this app, many inputs use raw <input className="...">
    // So if it doesn't look like Shadcn Input, fallback to standard input
    const isShadcn = !className?.includes("bg-zinc-");

    return (
      <>
        <NumericFormat
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          customInput={isShadcn ? Input : ("input" as any)}
          thousandSeparator={decimals ? "," : "."}
          decimalSeparator={decimals ? "." : ","}
          allowNegative={false}
          className={className}
          getInputRef={ref}
          value={value}
          defaultValue={defaultValue}
          onValueChange={(values, sourceInfo) => {
            setHiddenValue(values.value);
            if (onValueChange) {
              onValueChange(values, sourceInfo);
            }
          }}
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          onChange={onChange as any} // we still pass onChange if they want raw event, though value is formatted in e.target.value
          {...props}
          name={undefined} // Prevent submitting formatted value
        />
        {name && (
          <input type="hidden" name={name} value={hiddenValue ?? ""} />
        )}
      </>
    );
  }
);

CurrencyInput.displayName = "CurrencyInput";
