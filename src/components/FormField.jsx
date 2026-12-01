import { cloneElement, useId } from 'react'

export default function FormField({ label, error, required, hint, children, className = '' }) {
  const id = useId()
  const descriptions = [hint && id + '-hint', error && id + '-error'].filter(Boolean).join(' ')
  return <div className={'form-field ' + className}>
    <label htmlFor={id}>{label}{required && <span aria-hidden="true"> *</span>}</label>
    {cloneElement(children, {
      id, required, 'aria-invalid': error ? true : undefined,
      'aria-describedby': descriptions || undefined
    })}
    {hint && <small id={id + '-hint'} className="muted">{hint}</small>}
    {error && <small className="field-error" role="alert" id={id + '-error'}>{error}</small>}
  </div>
}
