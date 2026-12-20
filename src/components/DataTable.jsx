import { useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Search } from 'lucide-react'
import Select from './Select.jsx'
import { EmptyState } from './ScreenState.jsx'
import TableScroll from './TableScroll.jsx'

const size = 10
const collator = new Intl.Collator('en-IN', { numeric: true, sensitivity: 'base' })

function SelectionCheckbox({ ids, selected, onSelection, label }) {
  const all = ids.length > 0 && ids.every(id => selected.has(id))
  const some = ids.some(id => selected.has(id))

  return <label className="selection-target"><input type="checkbox" checked={all} disabled={!ids.length} aria-label={label}
    ref={input => { if (input) input.indeterminate = some && !all }}
    onChange={() => {
      const next = new Set(selected)
      for (const id of ids) {
        if (all) next.delete(id)
        else next.add(id)
      }
      onSelection([...next])
    }} /></label>
}

export default function DataTable({
  rows, columns, getId, search, searchBy, onSearch, filters = [], selected, onSelection,
  emptyTitle = 'No results', emptyText = 'Try changing or clearing the filters.', label, toolbar,
  showSearch = true, footer = true, paginated = true, scrollRows = paginated, resultLabel = 'result',
  sort: controlledSort, onSortChange, onRowClick
}) {
  const [query, setQuery] = useState('')
  const [localSort, setLocalSort] = useState(null)
  const [page, setPage] = useState(0)
  const sort = controlledSort === undefined ? localSort : controlledSort
  const updateSort = onSortChange ?? setLocalSort
  const selectedIds = useMemo(() => new Set(selected), [selected])
  const term = search ?? query
  const data = useMemo(() => {
    const needle = term.trim().toLowerCase()
    const filtered = needle ? rows.filter(row => String(searchBy?.(row) ?? '').toLowerCase().includes(needle)) : rows
    const compare = sort?.sortBy ?? columns.find(column => column.key === sort?.key)?.sort
    if (!compare) return filtered
    return [...filtered].sort((a, b) => {
      const left = compare(a)
      const right = compare(b)
      const order = typeof left === 'number' && typeof right === 'number' ? left - right : collator.compare(left, right)
      return sort.direction === 'ascending' ? order : -order
    })
  }, [rows, columns, searchBy, sort, term])
  const pages = Math.max(1, Math.ceil(data.length / size))
  const current = Math.min(page, pages - 1)
  const visible = paginated ? data.slice(current * size, current * size + size) : data
  const ids = visible.map(getId)

  return <section className="card data-card" aria-label={label}>
    {(showSearch || filters.length > 0 || toolbar) && <div className="table-toolbar">
      {showSearch && <label className="search-input">
        <Search size={17} aria-hidden="true" /><span className="sr-only">Search {label}</span>
        <input type="search" placeholder={'Search ' + label.toLowerCase()} value={term} onChange={event => {
          (onSearch ?? setQuery)(event.target.value)
          setPage(0)
        }} />
      </label>}
      {filters.map(filter => filter.options
        ? <Select key={filter.label} aria-label={filter.label} options={filter.options} value={filter.value} onChange={event => { filter.onChange(event.target.value); setPage(0) }} />
        : <label key={filter.label} className="inline-filter"><span>{filter.label}</span><input type={filter.type} value={filter.value} onChange={event => { filter.onChange(event.target.value); setPage(0) }} /></label>)}
      {toolbar}
    </div>}
    <TableScroll label={label + ' table scroll area'} scrollRows={scrollRows}>
      <table>
        <thead><tr>
          {selected && <th className="selection-cell" scope="col"><SelectionCheckbox ids={ids} selected={selectedIds} onSelection={onSelection}
            label={paginated ? 'Select rows on this page' : 'Select all matching ' + label.toLowerCase()} /></th>}
          {columns.map(column => {
            const direction = sort?.key === column.key ? sort.direction : undefined
            const Icon = direction === 'ascending' ? ArrowUp : direction === 'descending' ? ArrowDown : ArrowUpDown
            return <th key={column.key} scope="col" className={column.align === 'right' ? 'align-right' : undefined} aria-sort={direction}>
              {column.sort ? <button type="button" className="sort-button" onClick={() => {
                updateSort({ key: column.key, direction: direction === 'ascending' ? 'descending' : 'ascending' })
                setPage(0)
              }}>{column.label}<Icon size={13} aria-hidden="true" /></button> : column.label}
            </th>
          })}
        </tr></thead>
        <tbody>{visible.map((row, index) => {
          const id = ids[index]
          return <tr key={id} className={onRowClick ? 'cursor-pointer' : undefined} onClick={onRowClick ? event => {
            if (!event.target.closest('a,button,input,label,select,textarea')) onRowClick(row)
          } : undefined}>
            {selected && <td className="selection-cell"><SelectionCheckbox ids={[id]} selected={selectedIds} onSelection={onSelection} label={'Select ' + (row.name ?? row.orderId ?? id)} /></td>}
            {columns.map(column => <td key={column.key} className={column.align === 'right' ? 'align-right' : undefined}>{column.render ? column.render(row) : row[column.key]}</td>)}
          </tr>
        })}</tbody>
      </table>
    </TableScroll>
    {!data.length && <EmptyState title={emptyTitle}>{emptyText}</EmptyState>}
    {footer && !paginated && <div className="table-footer" role="status">
      {data.length} {resultLabel}{data.length === 1 ? '' : 's'}
    </div>}
    {footer && paginated && <div className="table-footer">
      <span>{data.length ? (current * size + 1) + '–' + Math.min((current + 1) * size, data.length) + ' of ' + data.length : '0 results'}</span>
      <div className="flex items-center gap-2">
        <button className="icon-button" type="button" aria-label="Previous page" disabled={!current} onClick={() => setPage(current - 1)}><ChevronLeft size={17} /></button>
        <span>Page {current + 1} of {pages}</span>
        <button className="icon-button" type="button" aria-label="Next page" disabled={current + 1 >= pages} onClick={() => setPage(current + 1)}><ChevronRight size={17} /></button>
      </div>
    </div>}
  </section>
}
