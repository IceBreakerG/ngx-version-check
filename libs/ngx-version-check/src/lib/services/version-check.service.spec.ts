import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http'
import { provideHttpClientTesting } from '@angular/common/http/testing'
import { createHttpFactory, HttpMethod } from '@ngneat/spectator'
import { VersionCheckService } from './version-check.service'
import { Version } from '../interfaces'

describe('VersionCheckService', () => {
  const createService = createHttpFactory({
    service: VersionCheckService,
    providers: [provideHttpClient(withInterceptorsFromDi()), provideHttpClientTesting()],
  })

  afterEach(() => {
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
    const { service, controller } = createService()

    service.startVersionChecking({ frequency: 1000 })
    service.startVersionChecking({ frequency: 1000 })

    jest.advanceTimersByTime(1000)

    const requests = controller.match(() => true)
    expect(requests.length).toBe(1)
    requests.forEach(request => request.flush({ version: '1.0.0', hash: 'abc123' }))
  })

  it('checkVersion does not call the notification when the version is unchanged', () => {
    const { service, controller } = createService()
    const notification = jest.fn()

    service.checkVersion(notification)

    const requests = controller.match(() => true)
    expect(requests.length).toBe(1)
    requests.forEach(request => request.flush({ version: '0.0.0', hash: '' }))

    expect(notification).not.toHaveBeenCalled()
  })

  it('checkVersion makes a GET request to version.json', () => {
    const { service, controller } = createService()

    service.checkVersion()

    const requests = controller.match(() => true)
    expect(requests.length).toBe(1)
    expect(requests[0].request.method).toBe(HttpMethod.GET)
    expect(requests[0].request.url).toMatch(/^version\.json\?t=/)
    requests.forEach(request => request.flush({ version: '0.0.0', hash: '' }))
  })

  it('checkVersion calls the notification and stops checking when the hash changes', () => {
    const { service, controller } = createService()
    const notification = jest.fn()
    const stopSpy = jest.spyOn(service, 'stopVersionChecking')

    const svc = service as any
    svc.currentHash = 'abc123'
    svc.currentVersion = '21.0.0'

    service.checkVersion(notification)

    const requests = controller.match(() => true)
    requests.forEach(request => request.flush({ version: '21.0.0', hash: 'def456' }))

    expect(notification).toHaveBeenCalledTimes(1)
    expect(stopSpy).toHaveBeenCalled()
    expect(service.newVersionAvailable()).toBe(true)
  })

  it('checkVersion calls the notification and stops checking when the version changes', () => {
    const { service, controller } = createService()
    const notification = jest.fn()
    const stopSpy = jest.spyOn(service, 'stopVersionChecking')

    const svc = service as any
    svc.currentHash = 'abc123'
    svc.currentVersion = '21.0.0'

    service.checkVersion(notification)

    const requests = controller.match(() => true)
    requests.forEach(request => request.flush({ version: '22.0.0', hash: 'abc123' }))

    expect(notification).toHaveBeenCalledTimes(1)
    expect(stopSpy).toHaveBeenCalled()
    expect(service.newVersionAvailable()).toBe(true)
  })

  it('checkVersion does not call the notification when neither hash nor version changed', () => {
    const { service, controller } = createService()
    const notification = jest.fn()

    const svc = service as any
    svc.currentHash = 'abc123'
    svc.currentVersion = '21.0.0'

    service.checkVersion(notification)

    const requests = controller.match(() => true)
    requests.forEach(request => request.flush({ version: '21.0.0', hash: 'abc123' }))

    expect(notification).not.toHaveBeenCalled()
    expect(service.newVersionAvailable()).toBe(false)
  })

  it('checkVersion logs an error and does not call the notification on failure', () => {
    const { service, controller } = createService()
    const notification = jest.fn()
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => undefined)

    const svc = service as any
    svc.currentHash = 'abc123'

    service.checkVersion(notification)

    const requests = controller.match(() => true)
    requests.forEach(request => request.error(new ProgressEvent('error')))

    expect(consoleSpy).toHaveBeenCalled()
    expect(notification).not.toHaveBeenCalled()
    expect(service.newVersionAvailable()).toBe(false)

    consoleSpy.mockRestore()
  })

  it('checkVersion does not call the notification when none is provided', () => {
    const { service, controller } = createService()

    const svc = service as any
    svc.currentHash = 'abc123'

    service.checkVersion()

    const requests = controller.match(() => true)
    requests.forEach(request => request.flush({ version: '0.0.0', hash: 'def456' }))

    expect(service.newVersionAvailable()).toBe(true)
  })
})

describe('VersionCheckService coverage gaps', () => {
  const createService = createHttpFactory({
    service: VersionCheckService,
    providers: [provideHttpClient(withInterceptorsFromDi()), provideHttpClientTesting()],
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('exposes hash and version signals reflecting the current values', () => {
    const { service } = createService()

    const svc = service as any
    svc.currentHash = 'abc123'
    svc.currentVersion = '21.0.0'
    svc.currentBuildDate = '2026.12.01'

    expect(service.hash()).toBe('abc123')
    expect(service.version()).toBe('21.0.0')
    expect(service.buildDate()).toBe('2026.12.01')
  })

  it('startVersionChecking uses the default frequency when none is provided', () => {
    jest.useFakeTimers()
    const { service, controller } = createService()

    service.startVersionChecking()

    jest.advanceTimersByTime(1800000)

    const requests = controller.match(() => true)
    expect(requests.length).toBe(1)
    requests.forEach(request => request.flush({ version: '0.0.0', hash: '' }))
  })

  it('startVersionChecking fires checkVersion on the interval and notifies on hash change', () => {
    jest.useFakeTimers()
    const { service, controller } = createService()
    const notification = jest.fn()

    const svc = service as any
    svc.currentHash = 'abc123'

    service.startVersionChecking({ frequency: 1000, notification })

    jest.advanceTimersByTime(1000)

    const requests = controller.match(() => true)
    expect(requests.length).toBe(1)
    requests.forEach(request => request.flush({ version: '21.0.0', hash: 'def456' }))

    expect(notification).toHaveBeenCalledTimes(1)
    expect(service.newVersionAvailable()).toBe(true)
  })

  it('checkVersion handles a response with missing hash and version fields', () => {
    const { service, controller } = createService()
    const notification = jest.fn()

    const svc = service as any
    svc.currentHash = 'abc123'
    svc.currentVersion = '21.0.0'

    service.checkVersion(notification)

    const requests = controller.match(() => true)
    requests.forEach(request => request.flush({}))

    expect(notification).not.toHaveBeenCalled()
    expect(service.newVersionAvailable()).toBe(false)
  })

  it('stopVersionChecking unsubscribes the interval so no further requests fire', () => {
    jest.useFakeTimers()
    const { service, controller } = createService()

    service.startVersionChecking({ frequency: 1000 })
    service.stopVersionChecking()

    jest.advanceTimersByTime(5000)

    expect(controller.match(() => true).length).toBe(0)
  })
})
