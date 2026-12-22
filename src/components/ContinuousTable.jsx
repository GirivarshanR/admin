import DataTable from './DataTable.jsx'
import SortMenu from './SortMenu.jsx'
import { useUrlFilters } from './useScreen.js'

function resolveSort(value, columns, sortAccessors) {
  const [, key, order] = /^([a-zA-Z][a-zA-Z0-9]*)-(asc|desc)$/.exec(value) ?? []
  const column = columns.find(item => item.key === key && item.sort)
  const sortBy = Object.hasOwn(sortAccessors, key) ? sortAccessors[key] : column?.sort
  return sortBy ? { key, direction: order === 'desc' ? 'descending' : 'ascending', sortBy } : null
}

const sortValue = ({ key, direction }) => key + (direction === 'descending' ? '-desc' : '-asc')

export default function ContinuousTable({ columns, sortOptions, sortAccessors = {}, sortParam = 'sort', toolbar, ...props }) {
  const filters = useUrlFilters()
  const requestedSort = filters.get(sortParam)
  const sort = resolveSort(requestedSort, columns, sortAccessors) ?? resolveSort(sortOptions[0].value, columns, sortAccessors)
  const value = sortValue(sort)
  const options = sortOptions.some(option => option.value === value) ? sortOptions : [
    ...sortOptions, { value, label: columns.find(column => column.key === sort.key).label + ' ' + sort.direction }
  ]

  return <DataTable {...props} columns={columns} paginated={false} sort={sort}
    onSortChange={next => filters.put(sortParam, sortValue(next))}
    toolbar={<>
      <SortMenu options={options} value={value} onChange={next => filters.put(sortParam, next)} />
      {toolbar}
    </>}
  />
}
