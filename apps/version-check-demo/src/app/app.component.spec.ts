import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http'
import { provideHttpClientTesting } from '@angular/common/http/testing'
import { createComponentFactory } from '@ngneat/spectator'
import { AppComponent } from './app.component'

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
