import React, { useMemo } from "react";
import StaticSearchableMultiSelect from "./common/StaticSearchableMultiSelect";
import {
  PREVENTIVE_ADVICE_OPTIONS,
  optionToSelectItem,
  parsePreventiveAdviceToItems,
  itemsToPreventiveAdviceString,
} from "../utils/preventiveAdviceOptions";

/**
 * Preventive advice picker — same dropdown/chip pattern as Chief Complaint (MHCU).
 */
export default function PreventiveAdviceSelect({ value = "", onChange, label }) {
  const items = useMemo(() => parsePreventiveAdviceToItems(value), [value]);

  const staticOptions = useMemo(
    () => PREVENTIVE_ADVICE_OPTIONS.map(optionToSelectItem),
    [],
  );

  return (
    <StaticSearchableMultiSelect
      label={label}
      options={staticOptions}
      value={items}
      onChange={(newItems) => onChange(itemsToPreventiveAdviceString(newItems))}
      placeholder="Search preventive advice (English / Hindi)..."
      allowManualAdd
      maxSelection={20}
    />
  );
}