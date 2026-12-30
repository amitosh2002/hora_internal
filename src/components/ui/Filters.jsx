import { Search } from "lucide-react";

export function SearchBox({ value, onChange, placeholder }) {
  return (
    <div className="ff-search">
      <Search size={14} />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
    </div>
  );
}

/** One choice out of a few. `options` are [value, label] pairs. */
export function Chips({ label, options, value, onChange }) {
  return (
    <div className="ff-filter-row" role="group" aria-label={label}>
      {options.map(([option, text]) => (
        <button key={option} type="button" aria-pressed={value === option}
          className={`ff-chip ${value === option ? "ff-chip--active" : ""}`} onClick={() => onChange(option)}>
          {text}
        </button>
      ))}
    </div>
  );
}
