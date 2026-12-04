import { useCallback } from 'react'
import { useParams } from 'react-router-dom'
import ScreenState, { NotFound } from '../../components/ScreenState.jsx'
import { useQuery } from '../../components/useScreen.js'
import { customReturns } from '../../services/customReturns.js'
import { categories, settings } from '../../services/index.js'
import { OrderView } from './OrderDetail.jsx'

export default function CustomOrderDetail() {
  const { id } = useParams()
  const load = useCallback(async () => {
    const details = await customReturns.options(id)
    if (!details) return null
    return Promise.all([details, categories.list(), settings.get()])
  }, [id])
  const query = useQuery(load)

  return <ScreenState query={query}>{result => {
    if (!result) return <NotFound title="Custom order not found" back="/orders" label="Back to orders" />
    const [details, groups, store] = result
    return <OrderView key={id} initial={details.order} orderReturns={details.cases} catalogue={[]} numbers={{}}
      groups={groups} store={store} hasReturnableItems={details.availableItems.some(item => item.availableQty > 0)} />
  }}</ScreenState>
}
