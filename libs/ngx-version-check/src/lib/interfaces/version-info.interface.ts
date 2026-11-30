/** The shape of the version.json file returned by the server. */
export interface VersionInfo {
  version: string
  hash: string
  timestamp?: string
}
