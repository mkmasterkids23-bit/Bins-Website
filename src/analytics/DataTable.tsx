import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronsUpDown, Search, X } from 'lucide-react';
import { EmptyState, TableSkeleton } from './states';
import { GhostButton } from './Surfaces';

// --------------------------------------------------------------------------
// DATA TABLE — searchable, sortable, keyboard-accessible
// --------------------------------------------------------------------------

export interface TableColumn<T> {
  key: string;
  header: string;
  /** Raw value used for sorting. */
  value: (row: T) => string | number | null | undefined;
  render?: (row: T) => React.ReactNode;
  align?: 'left' | 'right' | 'center';
  sortable?: boolean;
  width?: string;
}

export function DataTable<T extends { id: number | string }>(props: {
  columns: Array<TableColumn<T>>;
  rows: T[];
  loading?: boolean;
  searchPlaceholder?: string;
  emptyTitle: string;
  emptyReason: string;
  onRowClick?: (row: T) => void;
  pageSize?: number;
  searchKeys?: Array<(row: T) => string>;
  defaultSort?: { key: string; dir: 'asc' | 'desc' };
}): React.ReactElement {
  const {
    columns, rows, loading, searchPlaceholder, emptyTitle, emptyReason,
    onRowClick, pageSize, searchKeys, defaultSort,
  } = props;
  const keys = searchKeys || [];
  const size = pageSize || 10;
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<{ key: string; dir: 'asc' | 'desc' } | null>(
    defaultSort || null
  );
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let out = rows;
    if (q && keys.length > 0) {
      out = out.filter((row) => keys.some((fn) => fn(row).toLowerCase().includes(q)));
    }
    if (sort) {
      const col = columns.find((c) => c.key === sort.key);
      if (col) {
        out = [...out].sort((a, b) => {
          const av = col.value(a);
          const bv = col.value(b);
          if (av === null || av === undefined) return 1;
          if (bv === null || bv === undefined) return -1;
          const cmp =
            typeof av === 'number' && typeof bv === 'number'
              ? av - bv
              : String(av).localeCompare(String(bv), undefined, { numeric: true });
          return sort.dir === 'asc' ? cmp : -cmp;
        });
      }
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, query, sort, columns]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / size));
  const safePage = Math.min(page, totalPages - 1);
  const pageRows = filtered.slice(safePage * size, safePage * size + size);

  if (loading) return <TableSkeleton rows={8} cols={columns.length} />;

  const toggleSort = (key: string) =>
    setSort((s) =>
      s?.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'desc' }
    );

  return (
    <div>
      <div className="mb-2.5 flex flex-wrap items-center gap-2">
        {keys.length > 0 && (
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(0);
              }}
              placeholder={searchPlaceholder || 'Search…'}
              aria-label={searchPlaceholder || 'Search table'}
              className="w-full rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-8 text-[11.5px] font-medium text-slate-700 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
        <span className="ml-auto text-[10.5px] font-semibold text-slate-400">
          {filtered.length} of {rows.length} shown
        </span>
      </div>
      {pageRows.length === 0 ? (
        <EmptyState title={emptyTitle} reason={emptyReason} compact />
      ) : (
        <TableBody
          columns={columns}
          pageRows={pageRows}
          sort={sort}
          onSort={toggleSort}
          onRowClick={onRowClick}
        />
      )}
      {totalPages > 1 && (
        <div className="mt-2.5 flex items-center justify-between gap-2">
          <GhostButton onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={safePage === 0}>
            Previous
          </GhostButton>
          <span className="text-[10.5px] font-semibold text-slate-400">
            Page {safePage + 1} of {totalPages}
          </span>
          <GhostButton
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            disabled={safePage >= totalPages - 1}
          >
            Next
          </GhostButton>
        </div>
      )}
    </div>
  );
}

function TableBody<T extends { id: number | string }>(props: {
  columns: Array<TableColumn<T>>;
  pageRows: T[];
  sort: { key: string; dir: 'asc' | 'desc' } | null;
  onSort: (key: string) => void;
  onRowClick?: (row: T) => void;
}): React.ReactElement {
  const { columns, pageRows, sort, onSort, onRowClick } = props;
  return (
    <div className="-mx-4 overflow-x-auto px-4">
      <table className="w-full min-w-[640px] border-collapse text-left">
        <thead>
          <tr className="border-b border-slate-200 dark:border-slate-700">
            {columns.map((col) => (
              <th key={col.key} style={col.width ? { width: col.width } : undefined} className="px-2 py-2">
                {col.sortable === false ? (
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {col.header}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSort(col.key)}
                    aria-label={`Sort by ${col.header}`}
                    className="group inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    {col.header}
                    {sort?.key === col.key ? (
                      sort.dir === 'asc' ? (
                        <ArrowUp className="h-3 w-3 text-indigo-500" />
                      ) : (
                        <ArrowDown className="h-3 w-3 text-indigo-500" />
                      )
                    ) : (
                      <ChevronsUpDown className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-60" />
                    )}
                  </button>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {pageRows.map((row) => (
            <tr
              key={row.id}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              onKeyDown={
                onRowClick
                  ? (e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onRowClick(row);
                      }
                    }
                  : undefined
              }
              tabIndex={onRowClick ? 0 : undefined}
              className={`border-b border-slate-100 last:border-0 dark:border-slate-800 ${
                onRowClick
                  ? 'cursor-pointer hover:bg-indigo-50/50 focus:bg-indigo-50/50 focus:outline-none dark:hover:bg-indigo-500/5'
                  : ''
              }`}
            >
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={`px-2 py-2 text-[11.5px] font-medium text-slate-700 dark:text-slate-200 ${
                    col.align === 'right'
                      ? 'text-right tabular-nums'
                      : col.align === 'center'
                        ? 'text-center'
                        : ''
                  }`}
                >
                  {col.render ? col.render(row) : String(col.value(row) ?? '—')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
