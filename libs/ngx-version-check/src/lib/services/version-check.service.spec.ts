import { TestBed } from '@angular/core/testing'
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing'
import { VersionCheckService } from './version-check.service'
import { Version } from '../interfaces'
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http'

describe('VersionCheckService', () => {
  let sut: VersionCheckService
  let httpMock: HttpTestingController

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [],
      providers: [provideHttpClient(withInterceptorsFromDi()), provideHttpClientTesting()]
    })

    sut = TestBed.inject(VersionCheckService)
    httpMock = TestBed.inject(HttpTestingController)
  })

  afterEach(() => {
    httpMock.verify()
    jest.useRealTimers()
  })

  it('should be created', () => {
    const service: VersionCheckService = TestBed.inject(VersionCheckService)
    expect(service).toBeTruthy()
  })

  it('should have public methods defined', () => {
    expect(sut['checkVersion']).toBeDefined()
    expect(sut['startVersionChecking']).toBeDefined()
    expect(sut['stopVersionChecking']).toBeDefined()
  })

  it('should have public properties defined', () => {
    expect(sut['version']).toBeDefined()
    expect(sut['hash']).toBeDefined()
    expect(sut['newVersionAvailable']).toBeDefined()
  })

  it('expect interface to be defined', () => {
    const version: Version = {
      frequency: 10,
      notification: () => undefined
    }
    expect(version.frequency).toBeDefined()
    expect(version.notification).toBeDefined()
  })

  it('expect startVersionChecking to be called with defaults', () => {
    jest.spyOn(sut, 'startVersionChecking').mockImplementation(() => undefined)
    sut.startVersionChecking()

    expect(sut.startVersionChecking).toHaveBeenCalled()
  })

  it('expect startVersionChecking to be called with config', () => {
    jest.spyOn(sut, 'startVersionChecking').mockImplementation(() => undefined)
    sut.startVersionChecking({ frequency: 30000 })

    expect(sut.startVersionChecking).toHaveBeenCalled()
  })

  it('expect stopVersionChecking to be called', () => {
    jest.spyOn(sut, 'stopVersionChecking').mockImplementation(() => undefined)
    sut.stopVersionChecking()

    expect(sut.stopVersionChecking).toHaveBeenCalled()
  })

  it('stopVersionChecking is safe to call when never started', () => {
    expect(() => sut.stopVersionChecking()).not.toThrow()
  })

  it('stopVersionChecking is safe to call multiple times', () => {
    sut.startVersionChecking({ frequency: 1000 })

    expect(() => {
      sut.stopVersionChecking()
      sut.stopVersionChecking()
    }).not.toThrow()
  })

  it('startVersionChecking stops a previously running interval', () => {
    jest.useFakeTimers()
    sut.startVersionChecking({ frequency: 1000 })
    sut.startVersionChecking({ frequency: 1000 })

    jest.advanceTimersByTime(1000)

    const requests = httpMock.match(() => true)
    expect(requests.length).toBe(1)
    requests.forEach(request => request.flush({ version: '1.0.0', hash: 'abc123' }))
  })

  it('stops the version check interval when the service is destroyed', () => {
    jest.useFakeTimers()
    sut.startVersionChecking({ frequency: 1000 })

    TestBed.resetTestingModule()
    jest.advanceTimersByTime(5000)

    const requests = httpMock.match(() => true)
    expect(requests.length).toBe(0)
  })

  it('checkVersion does not call the notification when the version is unchanged', () => {
    const notification = jest.fn()

    sut.checkVersion(notification)

    const requests = httpMock.match(() => true)
    expect(requests.length).toBe(1)
    requests.forEach(request => request.flush({ version: '0.0.0', hash: '' }))

    expect(notification).not.toHaveBeenCalled()
  })
})
