# ngx-version-check

Angular 21+ library that polls `version.json` over HTTP and notifies your app when a new build is deployed. Built for standalone components and zoneless apps.

## Installation

```bash
npm install ngx-version-check
```

## Usage

### 1. Provide HttpClient

The service injects `HttpClient`, so your application must provide it (standalone apps):

```ts
import { ApplicationConfig } from '@angular/core'
import { provideHttpClient } from '@angular/common/http'

export const appConfig: ApplicationConfig = {
  providers: [provideHttpClient()]
}
```

### 2. Add the library's assets folder

Add the library's assets folder to your assets array (e.g. in `angular.json`):

```json
"assets": [
  {
    "glob": "**/*",
    "input": "./node_modules/ngx-version-check/assets",
    "output": "/"
  }
]
```

### 3. Start the service

Inject the service and start it from your component:

```ts
import { VersionCheckService } from 'ngx-version-check'

constructor(private versionCheckService: VersionCheckService) {}

ngOnInit() {
  this.versionCheckService.startVersionChecking({
    frequency: 300000,
    notification: this.showNotification,
  })
}
```

### Signals

- `version: Signal<string>` — current build version
- `hash: Signal<string>` — current build hash
- `buildDate: Signal<string>` — current build date (`YYYY.MM.DD`, informational)
- `newVersionAvailable: Signal<boolean>` — true when a new build is available

### Methods

- `checkVersion(notification?: () => void)` — check once
- `startVersionChecking(config?: { frequency?: number; notification?: () => void })` — start polling (default 30 minutes)
- `stopVersionChecking()` — stop polling

## Build Requirements

After your app builds, run the library's post-build script so `version.json` is stamped and the `{{POST_BUILD_ENTERS_*}}` placeholders in the main bundle are replaced. In your main `package.json`, add a script prefixed with `post` that triggers the library's post-build script, followed by the name of your project (the outputPath directory set in your `angular.json`, behind `dist`):

```json
{
  "scripts": {
    "build": "ng build",
    "postbuild": "node ./node_modules/ngx-version-check/build/post-build.cjs <your-project-name>"
  }
}
```

Replace `<your-project-name>` with your application's project name (the outputPath directory set in your `angular.json`, behind `dist`). The project name parameter is optional — if omitted, the base `dist` folder is used. The post-build script name should match your build script (e.g. `buildmyproject` -> `postbuildmyproject`).

## Versioning

The stamped version is the semver from the application's `package.json` (the project root where the build runs). If it is `0.0.0` (unreleased), the post-build script falls back to a date-based scheme (`YYYY.MM.DD`, optionally with a same-day revision counter). `version.json` also gains an informational `buildDate` field. See the repository README for full details and breaking changes.

## License

MIT
