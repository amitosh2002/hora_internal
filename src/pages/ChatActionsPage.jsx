import { useState } from "react";
import { Pencil } from "lucide-react";
import DataTable from "../components/ui/DataTable";
import Field from "../components/ui/Field";
import { SearchBox } from "../components/ui/Filters";
import FormModal from "../components/ui/FormModal";
import PageHeader from "../components/ui/PageHeader";
import Toggle from "../components/ui/Toggle";
import { useToast } from "../components/ui/toastContext";
import { LEVEL } from "../access";
import { useAction } from "../hooks/useAction";
import { useCan } from "../hooks/useCan";
import { useList } from "../hooks/useList";
import api from "../services/api";

const API = "/api/internal/chat-actions";

function ActionForm({ action, onClose, onSaved }) {
  const [description, setDescription] = useState(action.description || "");
  const save = async () => {
    await api.put(`${API}/${action._id}`, { description });
    onSaved();
  };
  return (
    <FormModal title={`Edit ${action.command}`} submitLabel="Save changes" onSubmit={save} onClose={onClose}>
      <Field label="Description" hint="The command itself is part of the app and cannot be renamed.">
        <input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What does this command do?" />
      </Field>
    </FormModal>
  );
}

export default function ChatActionsPage() {
  const list = useList(API);
  const act = useAction();
  const toast = useToast();
  const canEdit = useCan(LEVEL.EDITOR);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(null);

  const setActive = async (action, isActive) => {
    if (await act(() => api.put(`${API}/${action._id}`, { isActive }), `${action.command} ${isActive ? "turned on" : "turned off"}`)) list.reload();
  };
  const text = search.trim().toLowerCase();
  const rows = list.items.filter((a) => `${a.command} ${a.description || ""}`.toLowerCase().includes(text));

  const columns = [
    { header: "Active", cell: (a) => <Toggle on={a.isActive} disabled={!canEdit} label={`${a.command} active`} onChange={(on) => setActive(a, on)} /> },
    { header: "Command", cell: (a) => <code className="ff-code">{a.command}</code> },
    { header: "Description", cell: (a) => a.description || "—" },
    ...(canEdit ? [{ header: "Actions", cell: (a) => <button type="button" className="ff-action-btn" onClick={() => setEditing(a)}><Pencil size={12} /> Edit</button> }] : []),
  ];

  return (
    <>
      <PageHeader title="Chat Actions" subtitle="The slash commands people can use in chat." />
      <div className="ff-filters"><SearchBox value={search} onChange={setSearch} placeholder="Search commands" /></div>
      <DataTable list={list} rows={rows} rowKey="_id" columns={columns} emptyText="No commands found" isMuted={(a) => !a.isActive} />
      {editing && (
        <ActionForm action={editing} onClose={() => setEditing(null)}
          onSaved={() => { toast(`${editing.command} updated`); setEditing(null); list.reload(); }} />
      )}
    </>
  );
}
