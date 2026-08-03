/**
 * Table — minimal, accessible data table shell. Callers pass `columns`
 * (array of { key, header, render? }) and `rows`; this component takes
 * care of consistent borders, spacing, hover states, and empty/loading
 * delegation so every table in the app looks the same.
 */
export function Table({ columns, rows, getRowKey, emptyMessage = 'No data available.' }) {
  if (!rows || rows.length === 0) {
    return <p className="py-6 text-center text-sm text-slate-500">{emptyMessage}</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200">
            {columns.map((col) => (
              <th key={col.key} scope="col" className="whitespace-nowrap px-3 py-2 font-medium text-slate-500">
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row) => (
            <tr key={getRowKey(row)} className="transition-colors duration-200 hover:bg-slate-50">
              {columns.map((col) => (
                <td key={col.key} className="whitespace-nowrap px-3 py-3 text-slate-700">
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
