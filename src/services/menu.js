import { apiGet, apiPost } from './api.js'

const sectionKey = id => 'dripp-admin-section-link:' + id

async function listBySection() {
  const rows = await apiGet('/api/menu')
  const menuLinks = []
  const sectionLinks = []
  for (const row of rows) {
    const marker = window.localStorage.getItem(sectionKey(row._id))
    if (marker) sectionLinks.push({ item: row, presetId: marker === '1' ? null : marker })
    else menuLinks.push(row)
  }
  return { menuLinks, sectionLinks }
}

export const menu = {
  list: async () => (await listBySection()).menuLinks,
  listBySection,
  save: item => apiPost('/api/menu', item),
  moveToSection(id, presetId) {
    if (!id) throw new Error('This link could not be found.')
    try {
      const key = sectionKey(id)
      const previous = window.localStorage.getItem(key)
      const marker = presetId || previous || '1'
      if (marker !== previous) window.localStorage.setItem(key, marker)
      return marker === '1' ? null : marker
    } catch {
      throw new Error('Could not move this link to Section. Check that browser storage is available and try again.')
    }
  }
}
