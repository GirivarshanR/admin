function openArtwork() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('dripp-admin-artwork', 2)
    request.onupgradeneeded = event => {
      if (event.oldVersion < 1) request.result.createObjectStore('images')
      request.result.createObjectStore('custom-order-drafts')
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export async function artworkTransaction(mode, action, collection = 'images') {
  let database
  try {
    database = await openArtwork()
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(collection, mode)
      const request = action(transaction.objectStore(collection))
      transaction.oncomplete = () => resolve(request.result)
      transaction.onabort = () => reject(transaction.error)
      transaction.onerror = () => reject(transaction.error)
    })
  } catch {
    throw new Error('Could not access artwork saved in this browser.')
  } finally {
    database?.close()
  }
}

export async function readArtwork(key) {
  return (await artworkTransaction('readonly', store => store.get(key))) ?? []
}

export function saveArtwork(key, images) {
  return artworkTransaction('readwrite', store => store.put(images, key))
}

export function artworkFiles(files, maxSize = 5, formats = ['image/png', 'image/jpeg']) {
  const images = Array.from(files)
  if (images.some(file => !formats.includes(file.type) || file.size > maxSize * 1024 * 1024)) {
    throw new Error('Choose ' + (formats.includes('image/webp') ? 'JPG, PNG, or WEBP' : 'JPG or PNG') + ' images up to ' + maxSize + ' MB each.')
  }
  return images.map(file => ({ name: file.name, file }))
}
