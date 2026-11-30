// Angular Imports
import { computed, inject, Injectable, DestroyRef, Signal } from '@angular/core'
import { takeUntilDestroyed } from '@angular/core/rxjs-interop'
import { HttpClient } from '@angular/common/http'
import { interval, Subscription } from 'rxjs'

// Local Imports
import { Version, VersionInfo } from '../interfaces'

/**
 * Author: Henrik Peinar
 * https://blog.nodeswat.com/automagic-reload-for-clients-after-deploy-with-angular-4-8440c9fdd96c
 */
@Injectable({
  providedIn: 'root'
})
export class VersionCheckService {
  // Injections
  #http: HttpClient = inject(HttpClient)

  // Service Properties

  /** The build hash of the current application build */
  hash: Signal<string> = computed(() => this.#currentHash)

  /** Flag showing if a new version of the application is available. */
  newVersionAvailable: Signal<boolean> = computed(() => this.#newVersionAvailable)

  /** The timestamp of the current application build */
  timestamp: Signal<string> = computed(() => this.#timestamp)

  /** The version number of the current application build */
  version: Signal<string> = computed(() => this.#currentVersion)

  // Private Properties
  // The values of currentHash and currentVersion will be replaced by the post-build.js script
  #currentHash = '{{POST_BUILD_ENTERS_HASH_HERE}}'
  #currentVersion = '{{POST_BUILD_ENTERS_VERSION_HERE}}'
  #newVersionAvailable = false
  #timestamp = '{{POST_BUILD_ENTERS_TIMESTAMP_HERE}}'
  #destroyRef = inject(DestroyRef)
  #versionCheckInterval: Subscription | undefined

  /** Will do the call and check if the hash has changed or not. */
  checkVersion(notification?: () => void): void {
    // Timestamp these requests to invalidate caches
    this.#http.get<VersionInfo>(`version.json?t=${new Date().getTime()}`).subscribe(
      (response) => {
        this.#newVersionAvailable =
          this.hasHashChanged(this.#currentHash, response.hash) ||
          this.hasTimestampChanged(this.#timestamp, response.timestamp) ||
          this.hasVersionChanged(this.#currentVersion, response.version)

        // Stop checking for a new version if a new version is already available
        if (this.#newVersionAvailable) {
          this.stopVersionChecking()

          // Call the consuming client's notification method if one exists
          if (notification) notification()
        }
      },
      err => {
        console.error(err, 'Error checking version')
      }
    )
  }

  /**
   * Starts the version check interval for the specified frequency.
   * Any previously running interval is stopped first so only one check runs at a time.
   * @param config The configuration parameters for the notification function and version check frequency.
   */
  startVersionChecking(config: Version = {}): void {
    this.stopVersionChecking()

    const frequency = config.frequency ?? 1800000

    this.#versionCheckInterval = interval(frequency)
      .pipe(takeUntilDestroyed(this.#destroyRef))
      .subscribe({
        next: () => this.checkVersion(config.notification),
        complete: () => {
          this.#versionCheckInterval = undefined
        }
      })
  }

  /** Stops the version check interval. Safe to call when not running. */
  stopVersionChecking(): void {
    if (this.#versionCheckInterval) {
      this.#versionCheckInterval.unsubscribe()
      this.#versionCheckInterval = undefined
    }
  }

  //#region Private Methods

  /**
   * Checks if the hash has changed.
   * This file has the JS hash, if it is a different one than in the version.json
   * we are dealing with version change
   * @param currentHash The current hash of the application.
   * @param newHash The new application hash from the version.json file.
   * @returns Boolean value determining if the hash has changed between the application and version.json file.
   */
  private hasHashChanged(currentHash: string, newHash: string | undefined): boolean {
    if (!currentHash || !newHash || currentHash === '{{POST_BUILD_ENTERS_HASH_HERE}}') {
      return false
    }

    return currentHash !== newHash
  }

  /**
   * Checks if the timestamp value has changed.
   * This file has the JS timestamp, if it is a different one than in the version.json
   * we are dealing with version change.
   * @param currentTimestamp The current timestamp of the application.
   * @param newTimestamp The new application timestamp from the version.json file.
   * @returns Boolean value determining if the timestamp has changed between the application and version.json file.
   */
  private hasTimestampChanged(currentTimestamp: string, newTimestamp: string | undefined): boolean {
    if (!currentTimestamp || !newTimestamp || currentTimestamp === '{{POST_BUILD_ENTERS_TIMESTAMP_HERE}}') {
      return false
    }

    return currentTimestamp !== newTimestamp
  }

  /**
   * Checks if the version value has changed.
   * This file has the JS version, if it is a different one than in the version.json
   * we are dealing with version change.
   * @param currentVersion The current version of the application.
   * @param newVersion The new application version from the version.json file.
   * @returns Boolean value determining if the version has changed between the application and version.json file.
   */
  private hasVersionChanged(currentVersion: string, newVersion: string | undefined): boolean {
    if (!currentVersion || !newVersion || currentVersion === '{{POST_BUILD_ENTERS_VERSION_HERE}}') {
      return false
    }

    return currentVersion !== newVersion
  }
}
