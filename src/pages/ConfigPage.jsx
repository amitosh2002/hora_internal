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

const API = "/api/internal/config";

// The categories the backend's KeyValueModel accepts. Some older pairs are
// stored as "General", so categories are compared in upper case.
const CATEGORIES = [["GENERAL", "General"], ["SYSTEM", "System"], ["UI", "UI"], ["AUTH", "Auth"], ["API", "API"], ["FEATURE_FLAG", "Feature flag"]];
const categoryOf = (pair) => (pair?.category || "GENERAL").toUpperCase();

function PairForm({ pair, onClose, onSaved }) {
  const [form, setForm] = useState({
    key: pair?.key || "",
    value: pair?.value || "",
    category: categoryOf(pair),
    description: pair?.description || "",
    isActive: pair?.isActive ?? true,
  });
  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const save = async () => {
    const body = { ...form, key: form.key.trim(), value: form.value.trim() };
    if (pair) await api.put(`${API}/${pair._id}`, body);
    else await api.post(API, body);
    onSaved(`${body.key} ${pair ? "updated" : "created"}`);
  };

  return (
    <FormModal title={pair ? "Edit pair" : "New key-value pair"} submitLabel={pair ? "Save changes" : "Create pair"} onSubmit={save} onClose={onClose}>
      <Field label="Key" hint="Upper case with underscores">
        <input required value={form.key} placeholder="GLOBAL_TIMEOUT" onChange={(e) => setForm({ ...form, key: e.target.value.toUpperCase().replace(/\s/g, "_") })} />
      </Field>
      <Field label="Value" hint="Every staff member can read this. Never store a password or API key here.">
        <textarea required value={form.value} onChange={set("value")} onBlur={() => setForm({ ...form, value: form.value.trim() })} placeholder="5000" />
      </Field>
      <Field label="Category">
        <select value={form.category} onChange={set("category")}>{CATEGORIES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
      </Field>
      <Field label="Description"><input value={form.description} onChange={set("description")} placeholder="What is this for?" /></Field>
      <ToggleField label="Active" on={form.isActive} onChange={(isActive) => setForm({ ...form, isActive })} />
    </FormModal>
  );
}

export default function ConfigPage() {
  const list = useList(API);
  const act = useAction();
  const toast = useToast();
  const canEdit = useCan(LEVEL.EDITOR);
  const canDelete = useCan(LEVEL.EDITOR_PLUS);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [editing, setEditing] = useState(null); // a pair, or "new"

  const change = async (request, message) => {
    if (await act(request, message)) list.reload();
  };
  const text = search.trim().toLowerCase();
  const rows = list.items.filter((p) =>
    `${p.key} ${p.description || ""}`.toLowerCase().includes(text) && (category === "ALL" || categoryOf(p) === category));

  const columns = [
    {
      header: "Active",
      cell: (p) => (
        <Toggle on={p.isActive} disabled={!canEdit} label={`${p.key} active`}
          onChange={(isActive) => change(() => api.put(`${API}/${p._id}`, { isActive }), `${p.key} ${isActive ? "turned on" : "turned off"}`)} />
      ),
    },
    { header: "Key", cell: (p) => <code className="ff-code">{p.key}</code> },
    { header: "Value", cell: (p) => <span className="ff-value" title={p.value}>{p.value}</span> },
    { header: "Category", cell: (p) => <span className="ff-badge ff-badge--blue">{categoryOf(p)}</span> },
    { header: "Description", cell: (p) => p.description || "—" },
    {
      header: "Actions",
      cell: (p) => (
        <div className="ff-actions">
          <CopyButton value={p.value} />
          {canEdit && <button type="button" className="ff-action-btn" onClick={() => setEditing(p)}><Pencil size={12} /> Edit</button>}
          {canDelete && <ConfirmButton icon={Trash2} label="Delete" question={`Delete ${p.key}?`} onConfirm={() => change(() => api.delete(`${API}/${p._id}`), `${p.key} deleted`)} />}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Key-Value Pairs" subtitle="Platform-wide settings and limits."
        action={canEdit && <button type="button" className="ff-btn ff-btn--primary" onClick={() => setEditing("new")}><Plus size={14} /> New pair</button>} />
      <div className="ff-filters">
        <SearchBox value={search} onChange={setSearch} placeholder="Search by key or description" />
        <Chips label="Category" value={category} onChange={setCategory} options={[["ALL", "All"], ...CATEGORIES]} />
      </div>
      <DataTable list={list} rows={rows} rowKey="_id" columns={columns} emptyText="No pairs found" isMuted={(p) => !p.isActive} />
      {editing && (
        <PairForm pair={editing === "new" ? null : editing} onClose={() => setEditing(null)}
          onSaved={(message) => { setEditing(null); toast(message); list.reload(); }} />
      )}
    </>
  );
}
