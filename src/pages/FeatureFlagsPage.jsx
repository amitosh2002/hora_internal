import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import ConfirmButton from "../components/ui/ConfirmButton";
import CopyButton from "../components/ui/CopyButton";
import DataTable from "../components/ui/DataTable";
import Field from "../components/ui/Field";
import { Chips, SearchBox } from "../components/ui/Filters";
import FormModal from "../components/ui/FormModal";
import PageHeader from "../components/ui/PageHeader";
import Toggle from "../components/ui/Toggle";
import ToggleField from "../components/ui/ToggleField";
import { useToast } from "../components/ui/toastContext";
import { LEVEL } from "../access";
import { useAction } from "../hooks/useAction";
import { useCan } from "../hooks/useCan";
import { useList } from "../hooks/useList";
import api from "../services/api";

const API = "/api/internal/feature-flags";

// The categories the backend's FeatureFlagModel accepts.
const CATEGORIES = [["GENERAL", "General"], ["AI", "AI"], ["UI", "UI"], ["Infra", "Infra"], ["Reports", "Reports"]];
const COLORS = { AI: "purple", UI: "blue", Infra: "green", Reports: "amber" };

function FlagForm({ flag, onClose, onSaved }) {
  const [form, setForm] = useState({
    key: flag?.key || "",
    value: flag?.value || "",
    category: flag?.category || "GENERAL",
    description: flag?.description || "",
    active: flag?.active ?? true,
  });
  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const save = async () => {
    const body = { ...form, key: form.key.trim(), value: form.value.trim() };
    if (flag) await api.put(`${API}/${flag.id}`, body);
    else await api.post(API, body);
    onSaved(`${body.key} ${flag ? "updated" : "created"}`);
  };

  return (
    <FormModal title={flag ? "Edit flag" : "New feature flag"} submitLabel={flag ? "Save changes" : "Create flag"} onSubmit={save} onClose={onClose}>
      <Field label="Key" hint="Lower case with underscores">
        <input required value={form.key} placeholder="feature_key_name" onChange={(e) => setForm({ ...form, key: e.target.value.replace(/\s/g, "_").toLowerCase() })} />
      </Field>
      <Field label="Value">
        <textarea required value={form.value} onChange={set("value")} onBlur={() => setForm({ ...form, value: form.value.trim() })} placeholder="enabled" />
      </Field>
      <Field label="Category">
        <select value={form.category} onChange={set("category")}>{CATEGORIES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
      </Field>
      <Field label="Description"><input value={form.description} onChange={set("description")} placeholder="What does this flag control?" /></Field>
      <ToggleField label="Active" on={form.active} onChange={(active) => setForm({ ...form, active })} />
    </FormModal>
  );
}

export default function FeatureFlagsPage() {
  const list = useList(API);
  const act = useAction();
  const toast = useToast();
  const canEdit = useCan(LEVEL.EDITOR);
  const canDelete = useCan(LEVEL.EDITOR_PLUS);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [state, setState] = useState("ALL");
  const [editing, setEditing] = useState(null); // a flag, or "new"

  const change = async (request, message) => {
    if (await act(request, message)) list.reload();
  };
  const text = search.trim().toLowerCase();
  const rows = list.items.filter((f) =>
    `${f.key} ${f.description || ""}`.toLowerCase().includes(text)
    && (category === "ALL" || f.category === category)
    && (state === "ALL" || f.active === (state === "ON")));
  const active = list.items.filter((f) => f.active).length;

  const columns = [
    {
      header: "Active",
      cell: (f) => (
        <Toggle on={f.active} disabled={!canEdit} label={`${f.key} active`}
          onChange={(on) => change(() => api.put(`${API}/${f.id}`, { active: on }), `${f.key} ${on ? "turned on" : "turned off"}`)} />
      ),
    },
    { header: "Key", cell: (f) => <code className="ff-code">{f.key}</code> },
    { header: "Value", cell: (f) => <span className="ff-value" title={f.value}>{f.value}</span> },
    { header: "Category", cell: (f) => <span className={`ff-badge ff-badge--${COLORS[f.category] || "blue"}`}>{f.category}</span> },
    { header: "Description", cell: (f) => f.description || "—" },
    {
      header: "Actions",
      cell: (f) => (
        <div className="ff-actions">
          <CopyButton value={f.value} />
          {canEdit && <button type="button" className="ff-action-btn" onClick={() => setEditing(f)}><Pencil size={12} /> Edit</button>}
          {canDelete && <ConfirmButton icon={Trash2} label="Delete" question={`Delete ${f.key}?`} onConfirm={() => change(() => api.delete(`${API}/${f.id}`), `${f.key} deleted`)} />}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Feature Flags" subtitle={list.loading || list.error ? "Turn platform features on and off without a deployment." : `${active} of ${list.items.length} flags are active.`}
        action={canEdit && <button type="button" className="ff-btn ff-btn--primary" onClick={() => setEditing("new")}><Plus size={14} /> New flag</button>} />
      <div className="ff-filters">
        <SearchBox value={search} onChange={setSearch} placeholder="Search by key or description" />
        <Chips label="Category" value={category} onChange={setCategory} options={[["ALL", "All categories"], ...CATEGORIES]} />
        <Chips label="State" value={state} onChange={setState} options={[["ALL", "Any state"], ["ON", "Active"], ["OFF", "Inactive"]]} />
      </div>
      <DataTable list={list} rows={rows} rowKey="id" columns={columns} emptyText="No flags found" isMuted={(f) => !f.active} />
      {editing && (
        <FlagForm flag={editing === "new" ? null : editing} onClose={() => setEditing(null)}
          onSaved={(message) => { setEditing(null); toast(message); list.reload(); }} />
      )}
    </>
  );
}
