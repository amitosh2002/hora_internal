import { useCallback, useEffect, useState } from "react";
import { Ban, Link2, LogOut, Plus } from "lucide-react";
import ConfirmButton from "../components/ui/ConfirmButton";
import CopyButton from "../components/ui/CopyButton";
import DataTable from "../components/ui/DataTable";
import Field from "../components/ui/Field";
import FormModal from "../components/ui/FormModal";
import Modal from "../components/ui/Modal";
import PageHeader from "../components/ui/PageHeader";
import { useToast } from "../components/ui/toastContext";
import { useAction } from "../hooks/useAction";
import { useList } from "../hooks/useList";
import { errorMessage } from "../services/client";
import { DEMO_SIGNED_OUT, demoBackendUrl, demoSession } from "../services/demoApi";

const API = "/api/internal/demos";
const SUBTITLE = "Private workspaces with a fictional company. Each link works for 14 days.";
const STATUS = { active: ["Active", "green"], creating: ["Being made", "blue"], ended: ["Ended", "amber"], deleted: ["Deleted", "amber"] };

const formatDate = (value) => (value ? new Date(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) : "—");

function DemoLogin({ onSignedIn }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await demoSession.login(email.trim(), password);
      onSignedIn();
    } catch (err) {
      setError(errorMessage(err, "Signing in failed."));
      setBusy(false);
    }
  };

  return (
    <form className="ff-panel ff-form" onSubmit={submit}>
      <h2>Sign in to the demo server</h2>
      <p>Demos have their own server, with its own staff accounts.</p>
      <Field label="Email"><input type="email" required autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
      <Field label="Password"><input type="password" required autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
      {error && <p className="ff-error" role="alert">{error}</p>}
      <button type="submit" className="ff-btn ff-btn--primary" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}

function NewDemo({ onClose, onCreated }) {
  const [clientName, setClientName] = useState("");
  const create = async () => {
    const { data } = await demoSession.http.post(API, { clientName: clientName.trim() });
    onCreated(data);
  };
  return (
    <FormModal title="New demo" submitLabel="Create demo" onSubmit={create} onClose={onClose}>
      <Field label="Client name" hint="Only for this list; the client does not see it.">
        <input required maxLength={120} value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Acme" />
      </Field>
    </FormModal>
  );
}

function DemoList() {
  const list = useList(API, { client: demoSession.http, pick: (data) => data.demos });
  const act = useAction();
  const toast = useToast();
  const [creating, setCreating] = useState(false);
  const [made, setMade] = useState(null); // { demo, link }

  const showLink = (result) => {
    setCreating(false);
    setMade(result);
    list.reload();
  };
  const renew = async (demo) => {
    try {
      showLink((await demoSession.http.post(`${API}/${demo.demoId}/link`)).data);
    } catch (error) {
      toast(errorMessage(error, "A new link could not be made. The old one still works."), "error");
    }
  };
  const end = async (demo) => {
    if (await act(() => demoSession.http.post(`${API}/${demo.demoId}/revoke`), `The demo for ${demo.clientName} has ended`)) list.reload();
  };

  const columns = [
    { header: "Client", cell: (d) => <strong>{d.clientName}</strong> },
    { header: "Status", cell: (d) => <span className={`ff-badge ff-badge--${STATUS[d.status]?.[1] || "blue"}`}>{STATUS[d.status]?.[0] || d.status}</span> },
    { header: "Ends", cell: (d) => formatDate(d.expiresAt) },
    { header: "Opened", cell: (d) => (d.openCount ? `${d.openCount}×, last ${formatDate(d.lastOpenedAt)}` : "Not yet") },
    { header: "Made by", cell: (d) => d.createdBy },
    {
      header: "Actions",
      cell: (d) => d.status === "active" && (
        <div className="ff-actions">
          <ConfirmButton icon={Link2} label="New link" question="Replace the current link?" onConfirm={() => renew(d)} />
          <ConfirmButton icon={Ban} label="End demo" question="End it and delete its data?" onConfirm={() => end(d)} />
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Client Demos" subtitle={SUBTITLE}
        action={
          <div className="ff-actions">
            {!demoSession.hasPass() && (
              <button type="button" className="ff-btn ff-btn--ghost" onClick={() => { demoSession.logout(); window.dispatchEvent(new Event(DEMO_SIGNED_OUT)); }}><LogOut size={14} /> Sign out of demos</button>
            )}
            <button type="button" className="ff-btn ff-btn--primary" onClick={() => setCreating(true)}><Plus size={14} /> New demo</button>
          </div>
        } />
      <DataTable list={list} rows={list.items} rowKey="demoId" columns={columns} emptyText="No demos yet" isMuted={(d) => d.status !== "active"} />
      {creating && <NewDemo onClose={() => setCreating(false)} onCreated={showLink} />}
      {made && (
        <Modal title={`Demo link for ${made.demo.clientName}`} closeOnOverlay={false} onClose={() => setMade(null)}
          footer={<button type="button" className="ff-btn ff-btn--primary" onClick={() => setMade(null)}>Done</button>}>
          <p>Copy it now: it is not shown again. Anyone with the link can open the demo until {formatDate(made.demo.expiresAt)}.</p>
          <Field label="Link"><input readOnly value={made.link} onFocus={(e) => e.target.select()} /></Field>
          <CopyButton value={made.link} label="Copy link" />
        </Modal>
      )}
    </>
  );
}

export default function DemosPage() {
  const [signedIn, setSignedIn] = useState(null); // null while connecting
  const [error, setError] = useState(null);
  const onSignedOut = useCallback(() => setSignedIn(false), []);

  const connect = useCallback(
    () => demoSession.connect().then(setSignedIn, (err) => setError(errorMessage(err, "You could not be signed in to the demo server."))),
    [],
  );
  useEffect(() => {
    if (demoBackendUrl()) connect();
  }, [connect]);

  useEffect(() => {
    window.addEventListener(DEMO_SIGNED_OUT, onSignedOut);
    return () => window.removeEventListener(DEMO_SIGNED_OUT, onSignedOut);
  }, [onSignedOut]);

  if (!demoBackendUrl()) {
    return (
      <>
        <PageHeader title="Client Demos" subtitle={SUBTITLE} />
        <div className="ff-panel">
          <h2>The demo server is not connected</h2>
          <p>Set <code className="ff-code">VITE_DEMO_BACKEND_URL</code> to the demo backend&apos;s address and rebuild ToolBox.</p>
        </div>
      </>
    );
  }
  if (signedIn === null) {
    return (
      <>
        <PageHeader title="Client Demos" subtitle={SUBTITLE} />
        {error ? (
          <div className="ff-panel">
            <p className="ff-error" role="alert">{error}</p>
            <button type="button" className="ff-btn ff-btn--primary" onClick={() => { setError(null); connect(); }}>Try again</button>
          </div>
        ) : (
          <p role="status">Connecting to the demo server…</p>
        )}
      </>
    );
  }
  if (!signedIn) {
    return (
      <>
        <PageHeader title="Client Demos" subtitle={SUBTITLE} />
        <DemoLogin onSignedIn={() => setSignedIn(true)} />
      </>
    );
  }
  return <DemoList />;
}
