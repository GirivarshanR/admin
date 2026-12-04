import { artworkTransaction } from './browserArtwork.js'

const themeKey = userId => 'dripp-admin-theme:' + userId
const backgroundKey = userId => 'appearance-background:' + userId
const themes = ['light', 'dark', 'system']

export function readTheme(userId) {
  try {
    const value = localStorage.getItem(themeKey(userId))
    return themes.includes(value) ? value : 'light'
  } catch {
    return 'light'
  }
}

export function saveTheme(userId, value) {
  localStorage.setItem(themeKey(userId), value)
}

export const readBackground = userId =>
  artworkTransaction('readonly', store => store.get(backgroundKey(userId)))

export async function saveBackground(userId, file) {
  const validType = ['image/jpeg', 'image/png'].includes(file.type)
  if (!validType || !file.size || file.size > 2 * 1024 * 1024) {
    throw new Error('Choose a JPG or PNG image up to 2 MB.')
  }
  const bytes = new Uint8Array(await file.slice(0, 8).arrayBuffer())
  const signature = file.type === 'image/png' ? [137, 80, 78, 71, 13, 10, 26, 10] : [255, 216, 255]
  if (!signature.every((byte, index) => bytes[index] === byte)) {
    throw new Error('Choose a valid JPG or PNG image.')
  }
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
  } catch {
    throw new Error('This image could not be opened. Choose another file.')
  } finally {
    URL.revokeObjectURL(url)
  }
  try {
    await artworkTransaction('readwrite', store => store.put(file, backgroundKey(userId)))
  } catch {
    throw new Error('Could not save the background in this browser.')
  }
}

export async function removeBackground(userId) {
  try {
    await artworkTransaction('readwrite', store => store.delete(backgroundKey(userId)))
  } catch {
    throw new Error('Could not remove the background from this browser.')
  }
}
