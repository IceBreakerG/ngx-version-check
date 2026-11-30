/** The shape of the version.json file returned by the server. */
export interface VersionInfo {
  version: string
  hash: string
  timestamp?: string
  /** Informational build date (YYYY-MM-DD). Not used for the new-version check. */
  buildDate?: string
}
