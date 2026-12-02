import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http'
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing'
import { createComponentFactory } from '@ngneat/spectator'
import { AppComponent } from './app.component'
import { VersionCheckService } from 'ngx-version-check'

const createComponent = createComponentFactory({
  component: AppComponent,
  providers: [provideHttpClient(withInterceptorsFromDi()), provideHttpClientTesting()]
})

describe('AppComponent', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.classList.remove('dark')
  })

  it('should create the app', () => {
    const spectator = createComponent()

    expect(spectator.component).toBeTruthy()
  })

  it(`should have as title 'ngx-version-check'`, () => {
    const spectator = createComponent()

    expect(spectator.component.title).toEqual('ngx-version-check')
  })

  it('should render title and version details', () => {
    const spectator = createComponent()

    spectator.detectChanges()

    expect(spectator.element.querySelector('h1')?.textContent).toContain('ngx-version-check')
    expect(spectator.element.querySelector('.meta')?.textContent).toContain('Version')
    expect(spectator.element.querySelector('.meta')?.textContent).toContain('Hash')
    expect(spectator.element.querySelector('.meta')?.textContent).toContain('Build date')
  })

  it('toggles dark mode and persists the preference', () => {
    const spectator = createComponent()
    spectator.detectChanges()

    const button = spectator.element.querySelector('.toggle') as HTMLButtonElement
    expect(document.documentElement.classList.contains('dark')).toBe(false)

    button.click()

    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(localStorage.getItem('ngx-version-check-dark-mode')).toBe('true')

    button.click()

    expect(document.documentElement.classList.contains('dark')).toBe(false)
    expect(localStorage.getItem('ngx-version-check-dark-mode')).toBe('false')
  })
})

describe('AppComponent notification', () => {
  afterEach(() => {
    jest.useRealTimers()
    jest.restoreAllMocks()
  })

  it('shows an alert when a new version is detected', () => {
    jest.useFakeTimers()
    const spectator = createComponent()
    const alertSpy = jest.spyOn(window, 'alert').mockImplementation(() => undefined)

    const service = spectator.debugElement.injector.get(VersionCheckService)
    const svc = service as any
    svc.currentHash = 'abc123'

    // ngOnInit already started the interval; advance past the 30s frequency
    jest.advanceTimersByTime(30000)

    const requests = spectator.debugElement.injector.get(HttpTestingController).match(() => true)
    expect(requests.length).toBe(1)
    requests.forEach(request => request.flush({ version: '21.0.0', hash: 'def456' }))

    expect(alertSpy).toHaveBeenCalledWith('New Version Available')
  })
})
