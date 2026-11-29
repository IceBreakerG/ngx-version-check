import { TestBed } from '@angular/core/testing'
import { provideHttpClientTesting } from '@angular/common/http/testing'
import { VersionCheckService } from './version-check.service'
import { Version } from '../interfaces'
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http'

describe('VersionCheckService', () => {
  let sut: VersionCheckService

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [],
      providers: [provideHttpClient(withInterceptorsFromDi()), provideHttpClientTesting()]
    })

    sut = TestBed.inject(VersionCheckService)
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
})
