export interface Version {
  /** (Optional) The frequency in milliseconds (defaults to 30 minutes). */
  frequency?: number

  /** (Optional) The notification method to call from the client if there is a new version available. */
  notification?: () => void
}

/** The shape of the version.json file returned by the server. */
export interface VersionInfo {
  version: string
  hash: string
  timestamp?: string
}
