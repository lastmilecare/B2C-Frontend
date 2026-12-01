import React, { useEffect, useMemo, useState } from "react";
import { healthAlert } from "../../utils/healthSwal";

/**
 * Same UX as SearchableMultiSelect but filters a static options list (no API).
 */
const StaticSearchableMultiSelect = ({
  label,
  options = [],
  value = [],
  onChange,
  maxSelection = 20,
  placeholder = "Search...",
  allowManualAdd = false,
}) => {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 200);
    return () => clearTimeout(timer);
  }, [search]);

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return options.filter((item) => {
      if (value.find((v) => v.id === item.id)) return false;
      if (!q) return true;
      return String(item.name || "").toLowerCase().includes(q);
    });
  }, [options, value, debouncedSearch]);

  const handleSelect = (item) => {
    if (value.find((v) => v.id === item.id)) return;

    if (value.length >= maxSelection) {
      healthAlert({
        title: label || "Selection",
        text: `You can select up to ${maxSelection} items only.`,
        icon: "info",
      });
      return;
    }

    onChange([...value, item]);
    setSearch("");
  };

  const handleRemove = (id) => {
    onChange(value.filter((v) => v.id !== id));
  };

  const handleManualAdd = () => {
    const trimmed = search.trim();
    if (!trimmed) return;

    if (
      value.find((v) => v.name.toLowerCase() === trimmed.toLowerCase())
    ) {
      setSearch("");
      return;
    }

    if (value.length >= maxSelection) {
      healthAlert({
        title: label || "Selection",
        text: `You can select up to ${maxSelection} items only.`,
        icon: "info",
      });
      return;
    }

    onChange([
      ...value,
      {
        id: `manual-${Date.now()}`,
        name: trimmed,
        isManual: true,
      },
    ]);
    setSearch("");
  };

  const showList =
    open &&
    (filtered.length > 0 ||
      (allowManualAdd && debouncedSearch.trim().length > 0));

  return (
    <div className="mb-3 relative">
      <label className="text-sm text-gray-600 block mb-1">{label}</label>

      <input
        type="text"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          setTimeout(() => setOpen(false), 150);
        }}
        onKeyDown={(e) => {
          if (allowManualAdd && e.key === "Enter") {
            e.preventDefault();
            if (filtered.length === 1) {
              handleSelect(filtered[0]);
            } else {
              handleManualAdd();
            }
          }
        }}
        placeholder={placeholder}
        className="border border-gray-300 rounded-lg px-3 py-2 w-full text-sm focus:ring-2 focus:ring-sky-400 focus:outline-none"
      />

      {showList && (
        <ul className="absolute z-20 border border-gray-200 rounded-lg mt-1 bg-white shadow-sm max-h-48 overflow-y-auto w-full">
          {filtered.map((item) => (
            <li
              key={item.id}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => handleSelect(item)}
              className="px-3 py-2 text-sm hover:bg-sky-50 cursor-pointer"
            >
              {item.name}
            </li>
          ))}

          {allowManualAdd && debouncedSearch.trim() && (
            <li
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleManualAdd}
              className="px-3 py-2 text-sky-600 text-sm hover:bg-sky-50 cursor-pointer border-t font-medium"
            >
              Add &quot;{search.trim()}&quot; manually
            </li>
          )}
        </ul>
      )}

      <div className="flex flex-wrap gap-2 mt-2">
        {value?.map((item) => (
          <span
            key={item.id}
            className="bg-sky-100 text-sky-700 px-3 py-1 rounded-full text-xs flex items-center gap-1 max-w-full"
          >
            <span className="truncate">{item.name}</span>
            <button
              type="button"
              onClick={() => handleRemove(item.id)}
              className="cursor-pointer text-red-500 font-bold shrink-0"
            >
              ×
            </button>
          </span>
        ))}
      </div>
    </div>
  );
};

export default StaticSearchableMultiSelect;