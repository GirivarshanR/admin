import { useCallback, useEffect, useRef, useState } from 'react'
import { useBeforeUnload, useBlocker, useSearchParams } from 'react-router-dom'
import { useAdminLayout } from '../layouts/AdminLayout.jsx'

export function useQuery(load) {
  const [version, setVersion] = useState(0)
  const [state, setState] = useState({ source: load, data: undefined, error: null, loading: true })
  useEffect(() => {
    let current = true
    setState(previous => ({ source: load, data: previous.source === load ? previous.data : undefined, error: null, loading: previous.source !== load || previous.data === undefined }))
    Promise.resolve().then(load).then(
      data => { if (current) setState({ source: load, data, error: null, loading: false }) },
      error => { if (current) setState({ source: load, data: undefined, error, loading: false }) }
    )
    return () => { current = false }
  }, [load, version])
  const retry = useCallback(() => setVersion(value => value + 1), [])
  const replace = useCallback(update => setState(previous => ({ ...previous, data: update(previous.data) })), [])
  return state.source === load ? { ...state, retry, replace } : { data: undefined, loading: true, error: null, retry, replace }
}

export function useMutation() {
  const { notify } = useAdminLayout()
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState({})
  const pending = useRef(false)

  async function run(work, message, onSuccess, onError) {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setErrors({})
    try {
      const value = await work()
      if (message) notify(message)
      onSuccess?.(value)
      return value
    } catch (error) {
      setErrors(error.fields ?? {})
      notify(error.message, 'error')
      onError?.(error)
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  return { busy, errors, setErrors, run }
}

export function useUnsaved(dirty) {
  const bypass = useRef(false)
  const blocker = useBlocker(() => dirty && !bypass.current)
  useBeforeUnload(event => {
    if (dirty && !bypass.current) {
      event.preventDefault()
      event.returnValue = ''
    }
  })
  return { blocker, allow: () => { bypass.current = true } }
}

export function useUrlFilters() {
  const [params, setParams] = useSearchParams()
  return {
    get: key => params.get(key) ?? '',
    put: (key, value) => setParams(previous => {
      const next = new URLSearchParams(previous)
      if (value) next.set(key, value)
      else next.delete(key)
      return next
    }, { replace: true })
  }
}
