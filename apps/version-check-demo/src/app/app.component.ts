import { Component, inject, OnInit, Signal } from '@angular/core'
import { VersionCheckService } from 'ngx-version-check'

const CHECK_INTERVAL_MS = 30000

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent implements OnInit {
  title = 'ngx-version-check'

  private readonly versionCheckService = inject(VersionCheckService)

  hash: Signal<string> = this.versionCheckService.hash
  version: Signal<string> = this.versionCheckService.version

  private readonly showNotification = () => alert('New Version Available')

  ngOnInit() {
    this.versionCheckService.startVersionChecking({
      frequency: CHECK_INTERVAL_MS,
      notification: this.showNotification
    })
  }
}
