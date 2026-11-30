import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core'
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http'

export const appConfig: ApplicationConfig = {
  providers: [provideZoneChangeDetection(), provideHttpClient(withInterceptorsFromDi())]
}
