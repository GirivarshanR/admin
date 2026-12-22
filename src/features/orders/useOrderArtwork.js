import { useCallback } from 'react'
import { useQuery } from '../../components/useScreen.js'
import { readArtwork } from '../../services/browserArtwork.js'
import { orderArtworkUrl } from '../../services/operations.js'
import { downloadableAssetUrl, resolveAssetUrl } from '../../services/api.js'

// Resolves whichever artwork reference an item's custom.* fields carry
// (a catalogue design, an ephemeral admin-uploaded artwork, or the permanent
// image(s) a storefront custom-design request submitted) into one flat file
// list — shared between the items table and the dedicated artwork section
// so both resolve artwork identically.
export function useOrderItemArtwork(orderId, index, custom) {
  const load = useCallback(() => readArtwork('order:' + orderId + ':' + index), [orderId, index])
  const query = useQuery(load)
  const primary = custom?.artworkId
    ? [{ url: orderArtworkUrl(custom.artworkId), name: custom.name || 'Artwork', downloadUrl: orderArtworkUrl(custom.artworkId, true) }]
    : custom?.imageUrl ? [{ url: resolveAssetUrl(custom.imageUrl), name: custom.name || 'Artwork', downloadUrl: downloadableAssetUrl(custom.imageUrl) }]
    : custom?.images ? custom.images.map((image, index) => ({
      url: resolveAssetUrl(image.url), name: image.label || 'Design ' + (index + 1), downloadUrl: downloadableAssetUrl(image.url)
    }))
    : []
  return { query, primary }
}
