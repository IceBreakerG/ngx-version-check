import { TestBed } from '@angular/core/testing'
import { provideHttpClientTesting } from '@angular/common/http/testing'
import { AppComponent } from './app.component'
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http'

describe('AppComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [AppComponent],
      imports: [],
      providers: [provideHttpClient(withInterceptorsFromDi()), provideHttpClientTesting()]
    }).compileComponents()
  })

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent)
    const app = fixture.debugElement.componentInstance

    expect(app).toBeTruthy()
  })

  it(`should have as title 'ngx-version-check'`, () => {
    const fixture = TestBed.createComponent(AppComponent)
    const app = fixture.debugElement.componentInstance

    expect(app.title).toEqual('ngx-version-check')
  })

  it('should render title', () => {
    const fixture = TestBed.createComponent(AppComponent)

    fixture.detectChanges()

    const compiled = fixture.debugElement.nativeElement

    expect(compiled.querySelector('.content span').textContent).toContain('ngx-version-check app is running!')
  })
})
