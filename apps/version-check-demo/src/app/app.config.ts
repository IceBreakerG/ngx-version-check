import { ApplicationConfig, provideZonelessChangeDetection } from '@angular/core'
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http'

export const appConfig: ApplicationConfig = {
  providers: [provideZonelessChangeDetection(), provideHttpClient(withInterceptorsFromDi())]
}
