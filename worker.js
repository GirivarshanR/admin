export default {
  fetch(request) {
    const url = new URL(request.url)
    const target = "https://backend-viig.onrender.com" + url.pathname + url.search
    const proxied = new Request(target, request)
    if (!proxied.headers.has("Origin") && ["GET", "HEAD"].includes(request.method)) {
      proxied.headers.set("Origin", url.origin)
    }
    return fetch(proxied)
  }
}
