/**
 * Type tests for container, heading, table and chart.
 * The assertions are thin: the value is that these literals type-check.
 */

import { describe, it, expect } from 'vitest'
import type { ComponentType, TypedA2UIComponent } from '../../src/types/index.js'

describe('Data display components', () => {
  it('adds the names to ComponentType', () => {
    const types: ComponentType[] = ['container', 'heading', 'table', 'chart']
    expect(types).toHaveLength(4)
  })

  it('types a table with rows bound to the data model', () => {
    const table: TypedA2UIComponent<'table'> = {
      id: 'deals',
      type: 'table',
      properties: {
        caption: 'Open deals',
        columns: [
          { key: 'name', label: 'Account' },
          { key: 'days', label: 'Days quiet', align: 'right', sortable: true },
        ],
        rows: '/deals',
        rowKey: 'id',
        emptyText: 'No open deals',
        rowAction: 'open-deal',
      },
    }
    expect(table.properties?.columns).toHaveLength(2)
  })

  it('types a chart with literal data', () => {
    const chart: TypedA2UIComponent<'chart'> = {
      id: 'reply-time',
      type: 'chart',
      properties: {
        kind: 'line',
        title: 'Time to first reply',
        data: [{ week: 'Dec 1', hours: 2.8 }],
        x: 'week',
        series: [{ key: 'hours', label: 'Hours' }],
        goal: 1,
      },
    }
    expect(chart.properties?.kind).toBe('line')
  })

  it('types a heading', () => {
    const heading: TypedA2UIComponent<'heading'> = {
      id: 'h',
      type: 'heading',
      properties: { value: 'Welcome', level: 2 },
    }
    expect(heading.properties?.level).toBe(2)
  })
})
