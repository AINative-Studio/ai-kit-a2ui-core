/**
 * Reconnection Tests
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { A2UITransport } from '../../src/transport/transport.js'

/** A socket the test drives by hand. Like a real one, it reports closing later. */
class FakeSocket {
  static OPEN = 1
  static all: FakeSocket[] = []
  readyState = 0
  onopen: (() => void) | null = null
  onclose: (() => void) | null = null
  onerror: (() => void) | null = null
  onmessage: ((event: { data: string }) => void) | null = null

  constructor() {
    FakeSocket.all.push(this)
  }
  send() {}
  close() {
    this.readyState = 2
  }
  open() {
    this.readyState = 1
    this.onopen?.()
  }
  drop() {
    this.readyState = 3
    this.onclose?.()
  }
  fail() {
    this.onerror?.()
    this.drop()
  }
}

const socket = (index: number) => FakeSocket.all[index]!

describe('A2UITransport reconnection', () => {
  const original = global.WebSocket

  beforeEach(() => {
    vi.useFakeTimers()
    FakeSocket.all = []
    global.WebSocket = FakeSocket as unknown as typeof WebSocket
  })
  afterEach(() => {
    vi.useRealTimers()
    global.WebSocket = original
  })

  it('keeps trying after a failed attempt, up to the limit', async () => {
    const errors: string[] = []
    const transport = new A2UITransport('ws://x', { reconnectDelay: 100, maxReconnectAttempts: 3 })
    transport.on<Error>('error', (error) => errors.push(error.message))
    void transport.connect()
    socket(0).open()
    socket(0).drop()

    for (let attempt = 1; attempt <= 3; attempt++) {
      await vi.advanceTimersByTimeAsync(100)
      expect(FakeSocket.all).toHaveLength(attempt + 1)
      socket(attempt).fail()
    }
    await vi.advanceTimersByTimeAsync(10_000)
    expect(FakeSocket.all).toHaveLength(4)
    expect(errors).toContain('Max reconnect attempts reached')
    transport.disconnect()
  })

  it('counts attempts from zero again after a successful reconnect', async () => {
    const transport = new A2UITransport('ws://x', { reconnectDelay: 100, maxReconnectAttempts: 1 })
    void transport.connect()
    socket(0).open()
    for (let i = 0; i < 3; i++) {
      socket(i).drop()
      await vi.advanceTimersByTimeAsync(100)
      socket(i + 1).open()
    }
    expect(transport.status).toBe('connected')
    transport.disconnect()
  })

  it('does not retry when the first connection fails', async () => {
    const transport = new A2UITransport('ws://x', { reconnectDelay: 100 })
    transport.connect().catch(() => {})
    socket(0).fail()
    await vi.advanceTimersByTimeAsync(10_000)
    expect(FakeSocket.all).toHaveLength(1)
  })

  it('hears nothing more from a connection it closed', async () => {
    const statuses: string[] = []
    const transport = new A2UITransport('ws://x', { reconnectDelay: 100 })
    void transport.connect()
    socket(0).open()
    transport.disconnect()
    void transport.connect()
    socket(1).open()
    transport.on<string>('statusChange', (status) => statuses.push(status))

    socket(0).drop()
    await vi.advanceTimersByTimeAsync(1000)
    expect(statuses).toEqual([])
    expect(transport.isConnected).toBe(true)
    transport.disconnect()
  })
})
