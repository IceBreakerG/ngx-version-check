import { TestBed } from '@angular/core/testing'
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http'
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing'
import { createServiceFactory } from '@ngneat/spectator'
import { VersionCheckService } from './version-check.service'
import { Version } from '../interfaces'

describe('VersionCheckService', () => {
  const createService = createServiceFactory({
    service: VersionCheckService,
    providers: [provideHttpClient(withInterceptorsFromDi()), provideHttpClientTesting()],
  })

  let httpMock: HttpTestingController

  beforeEach(() => {
    httpMock = TestBed.inject(HttpTestingController)
  })

  afterEach(() => {
    httpMock.verify()
    jest.useRealTimers()
  })

  it('should be created', () => {
    const spectator = createService()

    expect(spectator.service).toBeTruthy()
  })

  it('should have public methods defined', () => {
    const { service } = createService()

    expect(service.checkVersion).toBeDefined()
    expect(service.startVersionChecking).toBeDefined()
    expect(service.stopVersionChecking).toBeDefined()
  })

  it('should have public properties defined', () => {
    const { service } = createService()

    expect(service.version).toBeDefined()
    expect(service.hash).toBeDefined()
    expect(service.newVersionAvailable).toBeDefined()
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
    const { service } = createService()
    const spy = jest.spyOn(service, 'startVersionChecking').mockImplementation(() => undefined)

    service.startVersionChecking()

    expect(spy).toHaveBeenCalled()
  })

  it('expect startVersionChecking to be called with config', () => {
    const { service } = createService()
    const spy = jest.spyOn(service, 'startVersionChecking').mockImplementation(() => undefined)

    service.startVersionChecking({ frequency: 30000 })

    expect(spy).toHaveBeenCalledWith({ frequency: 30000 })
  })

  it('expect stopVersionChecking to be called', () => {
    const { service } = createService()
    const spy = jest.spyOn(service, 'stopVersionChecking').mockImplementation(() => undefined)

    service.stopVersionChecking()

    expect(spy).toHaveBeenCalled()
  })

  it('stopVersionChecking is safe to call when never started', () => {
    const { service } = createService()

    expect(() => service.stopVersionChecking()).not.toThrow()
  })

  it('stopVersionChecking is safe to call multiple times', () => {
    const { service } = createService()

    service.startVersionChecking({ frequency: 1000 })

    expect(() => {
      service.stopVersionChecking()
      service.stopVersionChecking()
    }).not.toThrow()
  })

  it('startVersionChecking stops a previously running interval', () => {
    jest.useFakeTimers()
    const { service } = createService()

    service.startVersionChecking({ frequency: 1000 })
    service.startVersionChecking({ frequency: 1000 })

    jest.advanceTimersByTime(1000)

    const requests = httpMock.match(() => true)
    expect(requests.length).toBe(1)
    requests.forEach(request => request.flush({ version: '1.0.0', hash: 'abc123' }))
  })

  it('checkVersion does not call the notification when the version is unchanged', () => {
    const { service } = createService()
    const notification = jest.fn()

    service.checkVersion(notification)

    const requests = httpMock.match(() => true)
    expect(requests.length).toBe(1)
    requests.forEach(request => request.flush({ version: '0.0.0', hash: '' }))

    expect(notification).not.toHaveBeenCalled()
  })
})

describe('VersionCheckService (destroy)', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptorsFromDi()), provideHttpClientTesting()]
    })
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('stops the version check interval when the service is destroyed', () => {
    jest.useFakeTimers()
    const httpMock = TestBed.inject(HttpTestingController)
    const service = TestBed.inject(VersionCheckService)

    service.startVersionChecking({ frequency: 1000 })

    TestBed.resetTestingModule()
    jest.advanceTimersByTime(5000)

    const requests = httpMock.match(() => true)
    expect(requests.length).toBe(0)
  })

})
