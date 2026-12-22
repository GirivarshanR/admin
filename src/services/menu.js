import { apiDelete, apiGet, apiPost } from './api.js'

async function listBySection() {
  const rows = await apiGet('/api/menu')
  const menuLinks = rows.filter(row => !row.section)
  const sectionLinks = rows.filter(row => row.section).map(row => ({ item: row, presetId: row.section === 'custom' ? null : row.section }))
  return { menuLinks, sectionLinks }
}

export const menu = {
  list: async () => (await listBySection()).menuLinks,
  listBySection,
  save: item => apiPost('/api/menu', item),
  removeBySection: sectionId => apiDelete('/api/menu/section/' + encodeURIComponent(sectionId))
}
