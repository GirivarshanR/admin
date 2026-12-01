import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import FormField from '../../components/FormField.jsx'
import ImageField from '../../components/ImageField.jsx'
import ImagePreview from '../../components/ImagePreview.jsx'
import Toggle from '../../components/Toggle.jsx'
import { imageUrlAllowed } from '../../utils/validate.js'

export default function BannerForm({ banner, errors, onChange, onDelete, disabled }) {
  const [temporary, setTemporary] = useState('')
  const change = (key, value) => onChange({ ...banner, [key]: value })
  const input = (key, label, required) => <FormField label={label} required={required} error={errors[banner.id + '.' + key] ?? (key === 'placement' && banner.active ? errors.placement : undefined)}>
    <input value={banner[key]} onChange={event => change(key, event.target.value)} />
  </FormField>
  const source = temporary || (imageUrlAllowed(banner.imageUrl) ? banner.imageUrl : '')
  return <article className="border border-border">
    <div className="flex items-center justify-between gap-3 px-3 py-2 bg-surface border-b border-border">
      <h3>{banner.title || 'New banner'}</h3>
      <button className="icon-button subtle" type="button" aria-label={'Delete ' + (banner.title || 'new banner')} disabled={disabled} onClick={onDelete}><Trash2 size={16} /></button>
    </div>
    <div className="banner-editor">
      <div className="grid gap-3">
        <div className="form-grid">{input('placement', 'Placement', true)}{input('eyebrow', 'Eyebrow')}</div>
        {input('title', 'Title', true)}
        <FormField label="Text"><textarea value={banner.text} onChange={event => change('text', event.target.value)} /></FormField>
        {input('link', 'Link')}
        <ImageField value={{ url: banner.imageUrl, fileName: banner.imageFileName ?? '' }} onPreview={setTemporary}
          error={errors[banner.id + '.imageUrl']} onChange={({url, fileName}) => onChange({ ...banner, imageUrl: url, imageFileName: fileName })} />
        <Toggle label="Active banner" checked={banner.active} onChange={value => change('active', value)} />
      </div>
      <div className="grid gap-2 content-start">
        <h3>Live preview</h3>
        <div className="banner-preview">
          {source && <ImagePreview src={source} className="banner-preview-image" />}
          <div className="banner-preview-copy">
            {banner.eyebrow && <small>{banner.eyebrow}</small>}
            <h3>{banner.title || 'Banner title'}</h3>
            {banner.text && <p>{banner.text}</p>}
            {banner.link && <span className="preview-link">{banner.link}</span>}
          </div>
        </div>
      </div>
    </div>
  </article>
}
