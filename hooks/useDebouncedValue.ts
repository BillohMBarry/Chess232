"use client";

import { useEffect, useState } from "react";

export function useDebouncedValue<ValueType>(
  rawValue: ValueType,
  delayMilliseconds = 300
): ValueType {
  const [debouncedValue, setDebouncedValue] = useState<ValueType>(rawValue);

  useEffect(() => {
    const timerHandle = setTimeout(() => {
      setDebouncedValue(rawValue);
    }, delayMilliseconds);

    return () => {
      clearTimeout(timerHandle);
    };
  }, [rawValue, delayMilliseconds]);

  return debouncedValue;
}
