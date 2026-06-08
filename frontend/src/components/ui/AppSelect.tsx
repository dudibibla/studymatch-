import { useEffect, useId, useMemo, useRef, useState } from "react";
import "./AppSelect.css";

type AppSelectProps = {
  label: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  allowCustomValue?: boolean;
};

export function AppSelect({
  label,
  value,
  options,
  onChange,
  placeholder = "Select",
  disabled = false,
  allowCustomValue = false,
}: AppSelectProps) {
  const id = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const visibleOptions = useMemo(() => {
    if (!allowCustomValue || !value.trim()) return options;
    const query = value.trim().toLowerCase();
    return options.filter((option) => option.toLowerCase().includes(query));
  }, [allowCustomValue, options, value]);

  const selectedIndex = Math.max(0, visibleOptions.findIndex((option) => option === value));
  const activeIndex = visibleOptions.length > 0 ? Math.min(highlightedIndex, visibleOptions.length - 1) : 0;
  const listboxId = `${id}-listbox`;
  const labelId = `${id}-label`;

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open, selectedIndex]);

  function selectOption(option: string) {
    onChange(option);
    setOpen(false);
  }

  function openMenu() {
    setHighlightedIndex(selectedIndex);
    setOpen(true);
  }

  function moveHighlight(delta: number) {
    if (!visibleOptions.length) return;
    setHighlightedIndex((current) => {
      const next = current + delta;
      if (next < 0) return visibleOptions.length - 1;
      if (next >= visibleOptions.length) return 0;
      return next;
    });
  }

  function onTriggerKeyDown(event: React.KeyboardEvent<HTMLButtonElement | HTMLInputElement>) {
    if (disabled) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!open) openMenu();
      moveHighlight(1);
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) openMenu();
      moveHighlight(-1);
      return;
    }

    if (event.key === "Escape") {
      setOpen(false);
      return;
    }

    if (event.key === "Enter" && open && visibleOptions[activeIndex]) {
      event.preventDefault();
      selectOption(visibleOptions[activeIndex]);
      return;
    }

    if (!allowCustomValue && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      setOpen((current) => !current);
    }
  }

  return (
    <div className={`app-select${open ? " app-select--open" : ""}`} ref={rootRef}>
      <label className="app-select__label" id={labelId} htmlFor={allowCustomValue ? id : undefined}>
        {label}
      </label>

      {allowCustomValue ? (
        <input
          id={id}
          className="app-select__trigger app-select__input"
          value={value}
          placeholder={placeholder}
          disabled={disabled}
          aria-autocomplete="list"
          aria-controls={listboxId}
          aria-expanded={open}
          aria-labelledby={labelId}
          role="combobox"
          onChange={(event) => {
            onChange(event.target.value);
            openMenu();
          }}
          onFocus={openMenu}
          onKeyDown={onTriggerKeyDown}
        />
      ) : (
        <button
          id={id}
          className={`app-select__trigger${value ? "" : " app-select__trigger--placeholder"}`}
          type="button"
          disabled={disabled}
          aria-controls={listboxId}
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-labelledby={`${labelId} ${id}`}
          role="combobox"
          onClick={() => {
            if (open) {
              setOpen(false);
            } else {
              openMenu();
            }
          }}
          onKeyDown={onTriggerKeyDown}
        >
          <span>{value || placeholder}</span>
          <span className="app-select__chevron" aria-hidden="true" />
        </button>
      )}

      {open && (
        <div className="app-select__panel" id={listboxId} role="listbox" aria-labelledby={labelId}>
          {visibleOptions.length > 0 ? (
            visibleOptions.map((option, index) => {
              const selected = option === value;
              const highlighted = index === activeIndex;

              return (
                <button
                  key={option}
                  className={`app-select__option${selected ? " app-select__option--selected" : ""}${highlighted ? " app-select__option--highlighted" : ""}`}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onMouseEnter={() => setHighlightedIndex(index)}
                  onMouseDown={(event) => {
                    event.preventDefault();
                    selectOption(option);
                  }}
                >
                  {option}
                </button>
              );
            })
          ) : (
            <div className="app-select__empty">No matching options</div>
          )}
        </div>
      )}
    </div>
  );
}
