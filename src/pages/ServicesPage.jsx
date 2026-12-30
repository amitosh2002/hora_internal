import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import ConfirmButton from "../components/ui/ConfirmButton";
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

const API = "/api/hora/v1/services";

function ServiceForm({ service, onClose, onSaved }) {
  const [form, setForm] = useState({
    key: service?.key || "",
    name: service?.name || "",
    description: service?.description || "",
    planType: service?.planType || "FREE",
    isActive: service?.isActive ?? true,
  });
  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const save = async () => {
    const { key, ...rest } = form;
    if (service) await api.put(`${API}/${service.serviceId}`, rest);
    else await api.post(API, { key, ...rest });
    onSaved(service ? "Service updated" : "Service created");
  };

  return (
    <FormModal title={service ? "Edit service" : "New service"} submitLabel={service ? "Save changes" : "Create service"} onSubmit={save} onClose={onClose}>
      <Field label="Key" hint={service ? "The app refers to services by key, so it cannot change." : "Upper case with underscores"}>
        <input required disabled={Boolean(service)} value={form.key} placeholder="DORA_METRICS"
          onChange={(e) => setForm({ ...form, key: e.target.value.toUpperCase().replace(/\s+/g, "_") })} />
      </Field>
      <Field label="Name"><input required value={form.name} onChange={set("name")} placeholder="DORA Metrics" /></Field>
      <Field label="Description"><textarea value={form.description} onChange={set("description")} /></Field>
      <Field label="Plan">
        <select value={form.planType} onChange={set("planType")}><option value="FREE">Free</option><option value="PAID">Paid</option></select>
      </Field>
      <ToggleField label="Active" on={form.isActive} onChange={(isActive) => setForm({ ...form, isActive })} />
    </FormModal>
  );
}

export default function ServicesPage() {
  const list = useList(API);
  const act = useAction();
  const toast = useToast();
  const canEdit = useCan(LEVEL.EDITOR);
  const canDelete = useCan(LEVEL.ADMIN);
  const [search, setSearch] = useState("");
  const [plan, setPlan] = useState("ALL");
  const [state, setState] = useState("ALL");
  const [editing, setEditing] = useState(null); // a service, or "new"

  const change = async (request, message) => {
    if (await act(request, message)) list.reload();
  };
  const text = search.trim().toLowerCase();
  const rows = list.items.filter((s) =>
    `${s.key} ${s.name}`.toLowerCase().includes(text)
    && (plan === "ALL" || s.planType === plan)
    && (state === "ALL" || s.isActive === (state === "ON")));
  const active = list.items.filter((s) => s.isActive).length;

  const columns = [
    {
      header: "Active",
      cell: (s) => (
        <Toggle on={s.isActive} disabled={!canEdit} label={`${s.name} active`}
          onChange={(isActive) => change(() => api.put(`${API}/${s.serviceId}`, { isActive }), `${s.name} ${isActive ? "turned on" : "turned off"}`)} />
      ),
    },
    { header: "Key", cell: (s) => <code className="ff-code">{s.key}</code> },
    { header: "Name", cell: (s) => <strong>{s.name}</strong> },
    { header: "Description", cell: (s) => s.description || "—" },
    { header: "Plan", cell: (s) => <span className={`ff-badge ff-badge--${s.planType === "PAID" ? "amber" : "green"}`}>{s.planType === "PAID" ? "Paid" : "Free"}</span> },
    ...(canEdit ? [{
      header: "Actions",
      cell: (s) => (
        <div className="ff-actions">
          <button type="button" className="ff-action-btn" onClick={() => setEditing(s)}><Pencil size={12} /> Edit</button>
          {canDelete && <ConfirmButton icon={Trash2} label="Delete" question={`Delete ${s.key}?`} onConfirm={() => change(() => api.delete(`${API}/${s.serviceId}`), `${s.name} deleted`)} />}
        </div>
      ),
    }] : []),
  ];

  return (
    <>
      <PageHeader title="Service Management" subtitle={list.loading || list.error ? "The services projects can use, and whether each is free or paid." : `${active} of ${list.items.length} services are active.`}
        action={canEdit && <button type="button" className="ff-btn ff-btn--primary" onClick={() => setEditing("new")}><Plus size={14} /> New service</button>} />
      <div className="ff-filters">
        <SearchBox value={search} onChange={setSearch} placeholder="Search by key or name" />
        <Chips label="Plan" value={plan} onChange={setPlan} options={[["ALL", "All"], ["FREE", "Free"], ["PAID", "Paid"]]} />
        <Chips label="State" value={state} onChange={setState} options={[["ALL", "Any state"], ["ON", "Active"], ["OFF", "Inactive"]]} />
      </div>
      <DataTable list={list} rows={rows} rowKey="serviceId" columns={columns} emptyText="No services found" isMuted={(s) => !s.isActive} />
      {editing && (
        <ServiceForm service={editing === "new" ? null : editing} onClose={() => setEditing(null)}
          onSaved={(message) => { setEditing(null); toast(message); list.reload(); }} />
      )}
    </>
  );
}
