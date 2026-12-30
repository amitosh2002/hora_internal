import { useState } from "react";
import { useSelector } from "react-redux";
import { KeyRound, UserPlus } from "lucide-react";
import DataTable from "../components/ui/DataTable";
import Field from "../components/ui/Field";
import FormModal from "../components/ui/FormModal";
import PageHeader from "../components/ui/PageHeader";
import Toggle from "../components/ui/Toggle";
import { useToast } from "../components/ui/toastContext";
import { LEVEL, ROLES, roleLabel } from "../access";
import { useAction } from "../hooks/useAction";
import { useCan } from "../hooks/useCan";
import { useList } from "../hooks/useList";
import api from "../services/api";

const API = "/api/internal/users";
const MIN_PASSWORD = 10;

const RoleOptions = () => ROLES.map(({ level, label }) => <option key={level} value={level}>{label}</option>);

function NewStaff({ onClose, onSaved }) {
  const [form, setForm] = useState({ name: "", email: "", password: "", accessType: LEVEL.VIEWER });
  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });
  const save = async () => {
    await api.post(API, { ...form, email: form.email.trim(), accessType: Number(form.accessType) });
    onSaved(`${form.name} added`);
  };
  return (
    <FormModal title="Add staff member" submitLabel="Add" onSubmit={save} onClose={onClose}>
      <Field label="Full name"><input required value={form.name} onChange={set("name")} /></Field>
      <Field label="Work email"><input type="email" required autoComplete="off" value={form.email} onChange={set("email")} /></Field>
      <Field label="First password" hint={`At least ${MIN_PASSWORD} characters. Give it to them privately.`}>
        <input type="password" required minLength={MIN_PASSWORD} autoComplete="new-password" value={form.password} onChange={set("password")} />
      </Field>
      <Field label="Access level"><select value={form.accessType} onChange={set("accessType")}>{RoleOptions()}</select></Field>
    </FormModal>
  );
}

function ResetPassword({ member, onClose, onSaved }) {
  const [newPassword, setNewPassword] = useState("");
  const save = async () => {
    await api.post("/api/internal/auth/reset-password", { email: member.email, newPassword });
    onSaved(`Password changed for ${member.name}`);
  };
  return (
    <FormModal title={`New password for ${member.name}`} submitLabel="Change password" onSubmit={save} onClose={onClose}>
      <Field label="New password" hint={`At least ${MIN_PASSWORD} characters. Give it to them privately.`}>
        <input type="password" required minLength={MIN_PASSWORD} autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
      </Field>
    </FormModal>
  );
}

function StaffTable() {
  const me = useSelector((state) => state.auth.user);
  const list = useList(API);
  const act = useAction();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const [resetting, setResetting] = useState(null);

  const update = async (member, change, message) => {
    if (await act(() => api.put(`${API}/${member._id}`, change), message)) list.reload();
  };
  const saved = (message) => {
    setAdding(false);
    setResetting(null);
    toast(message);
    list.reload();
  };

  // Nobody can lock themselves out by changing their own account.
  const isMe = (member) => member._id === me.id;
  const columns = [
    { header: "Active", cell: (m) => <Toggle on={m.isActive} disabled={isMe(m)} label={`${m.name} active`} onChange={(isActive) => update(m, { isActive }, `${m.name} can ${isActive ? "sign in again" : "no longer sign in"}`)} /> },
    { header: "Name", cell: (m) => <strong>{m.name}{isMe(m) && " (you)"}</strong> },
    { header: "Email", cell: (m) => m.email },
    {
      header: "Access level",
      cell: (m) => (
        <select className="ff-select" aria-label={`Access level of ${m.name}`} value={m.accessType} disabled={isMe(m)}
          onChange={(e) => update(m, { accessType: Number(e.target.value) }, `${m.name} is now ${roleLabel(Number(e.target.value))}`)}>
          {RoleOptions()}
        </select>
      ),
    },
    { header: "Joined", cell: (m) => new Date(m.createdAt).toLocaleDateString() },
    { header: "Actions", cell: (m) => <button type="button" className="ff-action-btn" onClick={() => setResetting(m)}><KeyRound size={12} /> Set password</button> },
  ];

  return (
    <section>
      <div className="ff-section-head">
        <h2>Staff</h2>
        <button type="button" className="ff-btn ff-btn--primary" onClick={() => setAdding(true)}><UserPlus size={14} /> Add staff member</button>
      </div>
      <DataTable list={list} rows={list.items} rowKey="_id" columns={columns} emptyText="No staff accounts" isMuted={(m) => !m.isActive} />
      {adding && <NewStaff onClose={() => setAdding(false)} onSaved={saved} />}
      {resetting && <ResetPassword member={resetting} onClose={() => setResetting(null)} onSaved={saved} />}
    </section>
  );
}

export default function StaffPage() {
  const isSuperAdmin = useCan(LEVEL.SUPER_ADMIN);
  return (
    <>
      <PageHeader title="Staff & Access" subtitle="What each access level can do. A super admin can change yours." />
      <div className="tool-grid">
        {ROLES.map(({ level, label, can }) => (
          <div key={level} className="tool-card">
            <span className="ff-badge ff-badge--purple">{level}</span>
            <h2>{label}</h2>
            <p>{can}</p>
          </div>
        ))}
      </div>
      {isSuperAdmin && <StaffTable />}
    </>
  );
}
