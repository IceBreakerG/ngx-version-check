import { Component, inject, OnInit, Signal, signal } from '@angular/core'
import { VersionCheckService } from 'ngx-version-check'

const CHECK_INTERVAL_MS = 30000
const DARK_MODE_KEY = 'ngx-version-check-dark-mode'

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent implements OnInit {
  // Injections
  #versionCheckService = inject(VersionCheckService)

  // Service Properties
  buildDate: Signal<string> = this.#versionCheckService.buildDate
  darkMode = signal(this.#readStoredDarkMode())
  hash: Signal<string> = this.#versionCheckService.hash
  title = 'ngx-version-check'
  version: Signal<string> = this.#versionCheckService.version

  // Private Properties
  #showNotification = () => alert('New Version Available')

  ngOnInit() {
    this.#applyDarkMode()
    this.#versionCheckService.startVersionChecking({
      frequency: CHECK_INTERVAL_MS,
      notification: this.#showNotification
    })
  }

  toggleDarkMode() {
    this.darkMode.update(value => !value)
    this.#applyDarkMode()
  }

  #readStoredDarkMode(): boolean {
    const stored = localStorage.getItem(DARK_MODE_KEY)
    if (stored !== null) return stored === 'true'
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false
  }

  #applyDarkMode() {
    const enabled = this.darkMode()
    document.documentElement.classList.toggle('dark', enabled)
    localStorage.setItem(DARK_MODE_KEY, String(enabled))
  }
}
