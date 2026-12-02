import { Component, inject, OnInit, Signal } from '@angular/core'
import { VersionCheckService } from 'ngx-version-check'

const CHECK_INTERVAL_MS = 30000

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
  hash: Signal<string> = this.#versionCheckService.hash
  title = 'ngx-version-check'
  version: Signal<string> = this.#versionCheckService.version

  // Private Properties
  #showNotification = () => alert('New Version Available')

  ngOnInit() {
    this.#versionCheckService.startVersionChecking({
      frequency: CHECK_INTERVAL_MS,
      notification: this.#showNotification
    })
  }
}
