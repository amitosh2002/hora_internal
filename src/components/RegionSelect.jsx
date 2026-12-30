import { Globe } from "lucide-react";
import { REGIONS, getRegion, switchRegion } from "../services/regions";

export default function RegionSelect() {
  const region = getRegion();
  return (
    <div className={`region-select-wrap region-select-wrap--${region.toLowerCase()}`}>
      <Globe size={18} aria-hidden="true" />
      <select value={region} onChange={(e) => switchRegion(e.target.value)} className="region-select" aria-label="Region">
        {Object.keys(REGIONS).map((name) => <option key={name} value={name}>{name}</option>)}
      </select>
    </div>
  );
}
