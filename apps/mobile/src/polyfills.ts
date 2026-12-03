/**
 * polyfills.ts — MUST be the first import in main.tsx
 *
 * React Native's built-in URL class (Libraries/Blob/URL.js) throws
 * "URL.protocol is not implemented" in Hermes. expo-asset calls
 * new URL(manifestUrl).protocol at module-evaluation time, crashing
 * the app before AppRegistry.registerComponent is reached.
 *
 * We replace global.URL with a minimal spec-compliant implementation
 * that doesn't throw.
 */

function _parseHref(href: string) {
  let str = href
  let hash = ''
  const hashIdx = str.indexOf('#')
  if (hashIdx !== -1) {
    hash = str.slice(hashIdx)
    str = str.slice(0, hashIdx)
  }
  let search = ''
  const qIdx = str.indexOf('?')
  if (qIdx !== -1) {
    search = str.slice(qIdx)
    str = str.slice(0, qIdx)
  }
  let protocol = ''
  const protoIdx = str.indexOf('://')
  if (protoIdx !== -1) {
    protocol = str.slice(0, protoIdx + 1)
    str = str.slice(protoIdx + 3)
  }
  let pathname = '/'
  const slashIdx = str.indexOf('/')
  let hostPart = str
  if (slashIdx !== -1) {
    pathname = str.slice(slashIdx) || '/'
    hostPart = str.slice(0, slashIdx)
  }
  const atIdx = hostPart.indexOf('@')
  let username = ''
  let password = ''
  if (atIdx !== -1) {
    const userPass = hostPart.slice(0, atIdx)
    hostPart = hostPart.slice(atIdx + 1)
    const colonIdx = userPass.indexOf(':')
    if (colonIdx !== -1) {
      username = userPass.slice(0, colonIdx)
      password = userPass.slice(colonIdx + 1)
    } else {
      username = userPass
    }
  }
  let hostname = hostPart
  let port = ''
  const colonIdx = hostPart.lastIndexOf(':')
  if (colonIdx !== -1) {
    hostname = hostPart.slice(0, colonIdx)
    port = hostPart.slice(colonIdx + 1)
  }
  return { protocol, username, password, hostname, port, pathname, search, hash }
}

class _SafeURL {
  private readonly _href: string
  private readonly _parsed: ReturnType<typeof _parseHref>

  constructor(url: string, _base?: string | _SafeURL) {
    this._href = String(url)
    this._parsed = _parseHref(this._href)
  }

  get href()     { return this._href }
  get protocol() { return this._parsed.protocol }
  get username() { return this._parsed.username }
  get password() { return this._parsed.password }
  get hostname() { return this._parsed.hostname }
  get port()     { return this._parsed.port }
  get pathname() { return this._parsed.pathname }
  get search()   { return this._parsed.search }
  get hash()     { return this._parsed.hash }

  get host() {
    return this._parsed.port ? `${this._parsed.hostname}:${this._parsed.port}` : this._parsed.hostname
  }

  get origin() {
    return this._parsed.protocol ? `${this._parsed.protocol}//${this.host}` : 'null'
  }

  toString() { return this._href }
  toJSON()   { return this._href }

  static createObjectURL() { return '' }
  static revokeObjectURL(_url: string) { /* noop */ }
}

// Replace global.URL only if it is broken (throws on .protocol)
// so we don't interfere in environments where it works fine.
try {
  const _G = globalThis as typeof globalThis & { URL?: unknown }
  let broken = !_G.URL
  if (!broken) {
    try {
      void (new (_G.URL as new (s: string) => { protocol: string })('http://t.co')).protocol
    } catch {
      broken = true
    }
  }
  if (broken) {
    _G.URL = _SafeURL as unknown as typeof URL
  }
} catch { /* ignore */ }
