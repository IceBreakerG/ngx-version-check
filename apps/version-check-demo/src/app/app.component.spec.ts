import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http'
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { createComponentFactory } from '@ngneat/spectator'
import { AppComponent } from './app.component'
import { VersionCheckService } from 'ngx-version-check'

describe('AppComponent', () => {
  const createComponent = createComponentFactory({
    component: AppComponent,
    providers: [provideHttpClient(withInterceptorsFromDi()), provideHttpClientTesting()]
  })

  it('should create the app', () => {
    const spectator = createComponent()

    expect(spectator.component).toBeTruthy()
  })

  it(`should have as title 'ngx-version-check'`, () => {
    const spectator = createComponent()

    expect(spectator.component.title).toEqual('ngx-version-check')
  })

  it('should render title', () => {
    const spectator = createComponent()

    spectator.detectChanges()

    expect(spectator.element.querySelector('.content span')?.textContent).toContain('ngx-version-check app is running!')
  })
})

describe('AppComponent notification', () => {
  const createComponent = createComponentFactory({
    component: AppComponent,
    providers: [provideHttpClient(withInterceptorsFromDi()), provideHttpClientTesting()]
  })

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

    const requests = TestBed.inject(HttpTestingController).match(() => true)
    expect(requests.length).toBe(1)
    requests.forEach(request => request.flush({ version: '21.0.0', hash: 'def456' }))

    expect(alertSpy).toHaveBeenCalledWith('New Version Available')
  })
})
