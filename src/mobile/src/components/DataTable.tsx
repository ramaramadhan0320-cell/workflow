import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { colors, fonts, space } from '../theme'

export interface TableColumn<T> {
  key: string
  header: string
  width: number
  align?: 'left' | 'right'
  render: (row: T) => React.ReactNode
  // Role of the column in the stacked phone layout.
  mobile?: 'primary' | 'badge' | 'meta' | 'actions'
}

interface DataTableProps<T> {
  columns: TableColumn<T>[]
  rows: T[]
  keyExtractor: (row: T) => string
  emptyText: string
}

// The reference renders real tables that scroll horizontally on a phone. That
// cuts the actions column off on a real device, so phones get stacked records
// with the same data while tablets and desktops keep the table.
export function DataTable<T>({ columns, rows, keyExtractor, emptyText }: DataTableProps<T>) {
  const { width } = useWindowDimensions()
  const compact = width < 640
  const totalWidth = columns.reduce((sum, column) => sum + column.width, 0)

  if (rows.length === 0) {
    return <Text style={styles.empty}>{emptyText}</Text>
  }

  if (compact) {
    return (
      <View>
        {rows.map((row) => {
          const primary = columns.find((column) => column.mobile === 'primary') ?? columns[0]
          const badge = columns.find((column) => column.mobile === 'badge')
          const actions = columns.find((column) => column.mobile === 'actions')
          const meta = columns.filter(
            (column) => column !== primary && column !== badge && column !== actions,
          )
          return (
            <View key={keyExtractor(row)} style={styles.record}>
              <View style={styles.recordHead}>
                <View style={styles.recordPrimary}>{primary.render(row)}</View>
                {badge ? <View style={styles.recordBadge}>{badge.render(row)}</View> : null}
              </View>
              {meta.map((column) => (
                <View key={column.key} style={styles.metaRow}>
                  <Text style={styles.metaLabel}>{column.header}</Text>
                  <View style={styles.metaValue}>{column.render(row)}</View>
                </View>
              ))}
              {actions ? <View style={styles.recordActions}>{actions.render(row)}</View> : null}
            </View>
          )
        })}
      </View>
    )
  }

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View style={{ width: totalWidth }}>
        <View style={styles.headerRow}>
          {columns.map((column) => (
            <View key={column.key} style={[styles.cell, { width: column.width }]}>
              <Text style={[styles.th, column.align === 'right' ? styles.alignRight : null]}>
                {column.header}
              </Text>
            </View>
          ))}
        </View>
        {rows.map((row, index) => (
          <View key={keyExtractor(row)} style={[styles.row, index > 0 ? styles.rowDivider : null]}>
            {columns.map((column) => (
              <View key={column.key} style={[styles.cell, { width: column.width }]}>
                {column.render(row)}
              </View>
            ))}
          </View>
        ))}
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    backgroundColor: colors.slate50,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate200,
  },
  th: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.slate500,
  },
  alignRight: {
    textAlign: 'right',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.slate200,
  },
  cell: {
    paddingHorizontal: space(5),
    paddingVertical: space(3),
    justifyContent: 'center',
  },
  empty: {
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.slate500,
    textAlign: 'center',
    paddingHorizontal: space(5),
    paddingVertical: space(8),
  },
  record: {
    paddingHorizontal: space(4),
    paddingVertical: space(3),
    gap: space(1.5),
    borderBottomWidth: 1,
    borderBottomColor: colors.slate200,
  },
  recordHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space(3),
    marginBottom: space(1),
  },
  recordPrimary: {
    flex: 1,
    minWidth: 0,
  },
  recordBadge: {
    flexShrink: 0,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space(3),
  },
  metaLabel: {
    fontFamily: fonts.medium,
    fontSize: 11,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: colors.slate500,
  },
  metaValue: {
    flexShrink: 1,
    alignItems: 'flex-end',
  },
  recordActions: {
    marginTop: space(1),
  },
})
