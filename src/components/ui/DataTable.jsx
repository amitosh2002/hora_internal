import { Inbox } from "lucide-react";

/** A table with its loading, error and empty states. `columns`: [{ header, cell: (row) => node }]. */
export default function DataTable({ list, rows, rowKey, columns, emptyText, isMuted = () => false }) {
  if (list.loading) return <div className="ff-table ff-empty" role="status"><div className="ff-spinner" /><p>Loading…</p></div>;
  if (list.error && list.items.length === 0) {
    return (
      <div className="ff-table ff-empty" role="alert">
        <p>{list.error}</p>
        <button type="button" className="ff-btn ff-btn--ghost" onClick={list.retry}>Try again</button>
      </div>
    );
  }
  if (rows.length === 0) return <div className="ff-table ff-empty"><Inbox size={28} strokeWidth={1.2} /><p>{emptyText}</p></div>;

  return (
    <div className="ff-table">
      {list.error && <p className="ff-error" role="alert">This may be out of date. {list.error}</p>}
      <table>
        <thead><tr>{columns.map(({ header }) => <th key={header} scope="col">{header}</th>)}</tr></thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row[rowKey]} className={isMuted(row) ? "is-muted" : undefined}>
              {columns.map(({ header, cell }) => <td key={header} data-label={header}>{cell(row)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
