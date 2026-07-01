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

    return (
      <>
        <NumericFormat
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          customInput={Input as any}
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
