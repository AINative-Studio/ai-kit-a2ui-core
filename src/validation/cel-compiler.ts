/**
 * CEL Expression Compiler
 * Handles compilation and caching of CEL expressions for performance
 */

import { parse, Environment, type ParseResult } from '@marcbachmann/cel-js'
import type { CompiledCELExpression } from '../types/validation.js'

/**
 * Expression compilation cache
 * LRU cache with timestamp-based eviction
 */
export class CELCompilerCache {
    private cache: Map<string, CompiledCELExpression> = new Map()
    private maxSize: number
    private maxAge: number // milliseconds

    constructor(maxSize = 1000, maxAge = 3600000) { // 1 hour default
        this.maxSize = maxSize
        this.maxAge = maxAge
    }

    /**
     * Get compiled expression from cache
     */
    get(expression: string): CompiledCELExpression | undefined {
        const cached = this.cache.get(expression)

        if (!cached) {
            return undefined
        }

        // Check if expired
        if (Date.now() - cached.compiledAt > this.maxAge) {
            this.cache.delete(expression)
            return undefined
        }

        return cached
    }

    /**
     * Store compiled expression in cache
     */
    set(expression: string, compiled: unknown): void {
        // Evict oldest if cache is full
        if (this.cache.size >= this.maxSize) {
            const firstKey = this.cache.keys().next().value
            if (firstKey !== undefined) {
                this.cache.delete(firstKey)
            }
        }

        this.cache.set(expression, {
            source: expression,
            compiled,
            compiledAt: Date.now()
        })
    }

    /**
     * Clear all cached expressions
     */
    clear(): void {
        this.cache.clear()
    }

    /**
     * Get cache statistics
     */
    stats(): { size: number; maxSize: number; maxAge: number } {
        return {
            size: this.cache.size,
            maxSize: this.maxSize,
            maxAge: this.maxAge
        }
    }
}

/**
 * CEL Expression Compiler
 * Compiles CEL expressions with caching for performance
 */
export class CELCompiler {
    private cache: CELCompilerCache
    private environment: Pick<Environment, 'parse'>

    /**
     * @param cacheMaxSize - Max cached expressions. Default 1000.
     * @param cacheMaxAge - Cache entry TTL in ms. Default 1 hour.
     * @param environment - The CEL environment to parse against. Defaults
     *   to the library's global environment (no custom functions/types
     *   registered). Pass the same `Environment` instance a validator
     *   evaluates expressions against so compiled results are valid for
     *   that validator's custom functions (e.g. CELValidator's `unique`) -
     *   a ParseResult compiled against a different environment than the
     *   one it's evaluated in will fail to resolve those registrations.
     */
    constructor(cacheMaxSize?: number, cacheMaxAge?: number, environment?: Pick<Environment, 'parse'>) {
        this.cache = new CELCompilerCache(cacheMaxSize, cacheMaxAge)
        this.environment = environment ?? { parse }
    }

    /**
     * Compile a CEL expression
     * Returns cached version if available
     */
    compile(expression: string): ParseResult {
        // Check cache first
        const cached = this.cache.get(expression)
        if (cached) {
            return cached.compiled as ParseResult
        }

        // Compile expression
        try {
            const compiled = this.environment.parse(expression)

            // Store in cache
            this.cache.set(expression, compiled)

            return compiled
        } catch (error) {
            throw new CELCompilationError(
                `Failed to compile CEL expression: ${expression}`,
                expression,
                error instanceof Error ? error.message : String(error)
            )
        }
    }

    /**
     * Validate expression syntax without caching
     */
    validate(expression: string): { valid: boolean; error?: string } {
        try {
            this.environment.parse(expression)
            return { valid: true }
        } catch (error) {
            return {
                valid: false,
                error: error instanceof Error ? error.message : String(error)
            }
        }
    }

    /**
     * Clear compilation cache
     */
    clearCache(): void {
        this.cache.clear()
    }

    /**
     * Get cache statistics
     */
    getCacheStats(): { size: number; maxSize: number; maxAge: number } {
        return this.cache.stats()
    }
}

/**
 * CEL Compilation Error
 * Thrown when expression cannot be compiled
 */
export class CELCompilationError extends Error {
    constructor(
        message: string,
        public expression: string,
        public details: string
    ) {
        super(message)
        this.name = 'CELCompilationError'
    }
}

/**
 * Default singleton compiler instance
 */
export const defaultCompiler = new CELCompiler()
