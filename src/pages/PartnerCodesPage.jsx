import { useState } from "react";
import { Pencil, Plus } from "lucide-react";
import CopyButton from "../components/ui/CopyButton";
import DataTable from "../components/ui/DataTable";
import Field from "../components/ui/Field";
import { SearchBox } from "../components/ui/Filters";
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

const API = "/api/internal/partner-codes";

const hasEnded = ({ validUntil }) => Boolean(validUntil) && validUntil < new Date().toISOString().slice(0, 10);

function PartnerCodeForm({ partnerCode, onClose, onSaved }) {
  const [form, setForm] = useState({
    code: partnerCode?.code || "",
    partnerName: partnerCode?.partnerName || "",
    percentOff: String(partnerCode?.percentOff ?? ""),
    validUntil: partnerCode?.validUntil || "",
    includesTrial: partnerCode?.includesTrial ?? true,
    isActive: partnerCode?.isActive ?? true,
  });
  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const save = async () => {
    const { code, ...rest } = form;
    const settings = { ...rest, percentOff: Number(rest.percentOff), validUntil: rest.validUntil || null };
    if (partnerCode) await api.put(`${API}/${encodeURIComponent(code)}`, settings);
    else await api.post(API, { code, ...settings });
    onSaved(`${code} ${partnerCode ? "updated" : "created"}`);
  };

  return (
    <FormModal title={partnerCode ? `Edit ${partnerCode.code}` : "New partner code"} submitLabel={partnerCode ? "Save changes" : "Create code"} onSubmit={save} onClose={onClose}>
      <Field label="Code" hint={partnerCode ? "Projects refer to this code, so it cannot change." : "What clients type when they create a project. Use WEBSITE for everyone without a partner."}>
        <input required minLength={3} maxLength={40} pattern="[A-Z0-9_\-]+" title="Letters, numbers, dashes and underscores" disabled={Boolean(partnerCode)}
          value={form.code} placeholder="ACME20" onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase().replace(/\s/g, "") })} />
      </Field>
      <Field label="Partner name"><input required maxLength={120} value={form.partnerName} onChange={set("partnerName")} placeholder="Acme" /></Field>
      <Field label="Discount (%)" hint="Taken off every invoice created from now on. Invoices already issued keep their amount.">
        <input type="number" required min={0} max={100} step={1} value={form.percentOff} onChange={set("percentOff")} placeholder="20" />
      </Field>
      <Field label="Last day (optional)" hint="An invoice whose period starts on or before this day still gets the discount.">
        <input type="date" value={form.validUntil} onChange={set("validUntil")} />
      </Field>
      <ToggleField label="Free trial" hint="New projects with this code start with the free trial. When off, they are billed from the first day."
        on={form.includesTrial} onChange={(includesTrial) => setForm({ ...form, includesTrial })} />
      <ToggleField label="Active" on={form.isActive} onChange={(isActive) => setForm({ ...form, isActive })} />
    </FormModal>
  );
}

export default function PartnerCodesPage() {
  const list = useList(API);
  const act = useAction();
  const toast = useToast();
  const canEdit = useCan(LEVEL.ADMIN);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(null); // a code, or "new"

  const setActive = async ({ code }, isActive) => {
    if (await act(() => api.put(`${API}/${encodeURIComponent(code)}`, { isActive }), `${code} ${isActive ? "turned on" : "turned off"}`)) list.reload();
  };
  const text = search.trim().toLowerCase();
  const rows = list.items.filter((p) => `${p.code} ${p.partnerName}`.toLowerCase().includes(text));

  const columns = [
    { header: "Active", cell: (p) => <Toggle on={p.isActive} disabled={!canEdit} label={`${p.code} active`} onChange={(on) => setActive(p, on)} /> },
    { header: "Code", cell: (p) => <code className="ff-code">{p.code}</code> },
    { header: "Partner", cell: (p) => <strong>{p.partnerName}</strong> },
    { header: "Discount", cell: (p) => `${p.percentOff}%` },
    { header: "Last day", cell: (p) => (p.validUntil ? <>{p.validUntil} {hasEnded(p) && <span className="ff-badge ff-badge--amber">Ended</span>}</> : "No end date") },
    { header: "New projects", cell: (p) => (p.includesTrial ? "Free trial first" : "Billed from day one") },
    { header: "Projects", cell: (p) => p.projects },
    {
      header: "Actions",
      cell: (p) => (
        <div className="ff-actions">
          <CopyButton value={p.code} />
          {canEdit && <button type="button" className="ff-action-btn" onClick={() => setEditing(p)}><Pencil size={12} /> Edit</button>}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Partner Discounts" subtitle="Partner codes and the discount each takes off the invoices of its projects."
        action={canEdit && <button type="button" className="ff-btn ff-btn--primary" onClick={() => setEditing("new")}><Plus size={14} /> New code</button>} />
      <div className="ff-filters"><SearchBox value={search} onChange={setSearch} placeholder="Search by code or partner" /></div>
      <DataTable list={list} rows={rows} rowKey="code" columns={columns} emptyText="No partner codes found" isMuted={(p) => !p.isActive || hasEnded(p)} />
      {editing && (
        <PartnerCodeForm partnerCode={editing === "new" ? null : editing} onClose={() => setEditing(null)}
          onSaved={(message) => { setEditing(null); toast(message); list.reload(); }} />
      )}
    </>
  );
}
