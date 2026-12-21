export default function DataTable({ columns, rows, onEdit, onDelete }) {
  return (
    <table style={{ width: "100%", borderCollapse: "collapse" }}>
      <thead>
        <tr>
          {columns.map((c) => (
            <th key={c.key} align="left">{c.label}</th>
          ))}
          {(onEdit || onDelete) && <th>Actions</th>}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.id} style={{ borderTop: "1px solid #ddd" }}>
            {columns.map((c) => (
              <td key={c.key}>{c.render ? c.render(r) : r[c.key]}</td>
            ))}
            {(onEdit || onDelete) && (
              <td>
                {onEdit && <button onClick={() => onEdit(r)}>Edit</button>}
                {onDelete && <button onClick={() => onDelete(r)}>Delete</button>}
              </td>
            )}
          </tr>
        ))}
        {rows.length === 0 && (
          <tr><td colSpan={columns.length + 1}>No data</td></tr>
        )}
      </tbody>
    </table>
  );
}