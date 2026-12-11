/**
 * CELCompiler / CELCompilerCache Tests
 *
 * No dedicated test file existed for this module before - its only
 * indirect coverage was a flaky wall-clock benchmark in
 * cel-integration.test.ts that exercised CELValidator.validate(), a
 * method that bypasses this cache entirely (parses via
 * celEnvironment.parse() directly). See core#128/#129.
 */

import { describe, test, expect, beforeEach } from 'vitest'
import { CELCompiler, CELCompilationError } from '../../src/validation/cel-compiler.js'

describe('CELCompiler', () => {
    let compiler: CELCompiler

    beforeEach(() => {
        compiler = new CELCompiler()
    })

    describe('compile()', () => {
        test('caches a compiled expression across repeated calls', () => {
            const expression = 'value > 0 && value < 100'

            expect(compiler.getCacheStats().size).toBe(0)

            for (let i = 0; i < 100; i++) {
                compiler.compile(expression)
            }

            // One compile, reused for every subsequent call.
            expect(compiler.getCacheStats().size).toBe(1)
        })

        test('returns the same compiled result on a cache hit', () => {
            const expression = 'value > 0'

            const first = compiler.compile(expression)
            const second = compiler.compile(expression)

            expect(second).toBe(first)
        })

        test('caches distinct expressions separately', () => {
            compiler.compile('value > 0')
            compiler.compile('value < 100')
            compiler.compile('value > 0') // repeat, should not add a third entry

            expect(compiler.getCacheStats().size).toBe(2)
        })

        test('throws CELCompilationError for invalid syntax and does not cache it', () => {
            expect(() => compiler.compile('value >>> invalid')).toThrow(CELCompilationError)
            expect(compiler.getCacheStats().size).toBe(0)
        })

        test('respects a configured max cache size with LRU-style eviction', () => {
            const small = new CELCompiler(2)

            small.compile('a > 0')
            small.compile('b > 0')
            small.compile('c > 0') // evicts the oldest entry ('a > 0')

            expect(small.getCacheStats().size).toBe(2)
        })
    })

    describe('clearCache()', () => {
        test('empties the cache', () => {
            compiler.compile('value > 0')
            expect(compiler.getCacheStats().size).toBe(1)

            compiler.clearCache()

            expect(compiler.getCacheStats().size).toBe(0)
        })
    })

    describe('validate()', () => {
        test('does not populate the cache (documented as "without caching")', () => {
            compiler.validate('value > 0')
            expect(compiler.getCacheStats().size).toBe(0)
        })

        test('returns valid: true for well-formed syntax', () => {
            expect(compiler.validate('value > 0').valid).toBe(true)
        })

        test('returns valid: false with an error message for malformed syntax', () => {
            const result = compiler.validate('value >>> invalid')
            expect(result.valid).toBe(false)
            expect(result.error).toBeTruthy()
        })
    })
})
