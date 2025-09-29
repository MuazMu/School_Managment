import * as React from 'react'
import { CalendarIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

export interface DateRange {
  from?: Date
  to?: Date
}

interface DatePickerWithRangeProps extends React.HTMLAttributes<HTMLDivElement> {
  date?: DateRange
  onDateChange?: (date: DateRange | undefined) => void
  placeholder?: string
}

export function DatePickerWithRange({
  className,
  date,
  onDateChange,
  placeholder = "Select date range",
  ...props
}: DatePickerWithRangeProps) {
  const [fromDate, setFromDate] = React.useState(date?.from ? date.from.toISOString().split('T')[0] : '')
  const [toDate, setToDate] = React.useState(date?.to ? date.to.toISOString().split('T')[0] : '')

  const handleFromDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newFromDate = e.target.value
    setFromDate(newFromDate)

    const dateFrom = newFromDate ? new Date(newFromDate) : undefined
    const dateTo = toDate ? new Date(toDate) : undefined

    if (onDateChange) {
      onDateChange({ from: dateFrom, to: dateTo })
    }
  }

  const handleToDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newToDate = e.target.value
    setToDate(newToDate)

    const dateFrom = fromDate ? new Date(fromDate) : undefined
    const dateTo = newToDate ? new Date(newToDate) : undefined

    if (onDateChange) {
      onDateChange({ from: dateFrom, to: dateTo })
    }
  }

  return (
    <div className={cn("grid gap-2", className)} {...props}>
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-2 border rounded-lg px-3 py-2 bg-white">
          <CalendarIcon className="h-4 w-4 text-gray-500" />
          <Input
            type="date"
            value={fromDate}
            onChange={handleFromDateChange}
            className="border-0 p-0 focus:ring-0 bg-transparent"
            placeholder="From date"
          />
        </div>
        <span className="text-gray-500">to</span>
        <div className="flex items-center gap-2 border rounded-lg px-3 py-2 bg-white">
          <CalendarIcon className="h-4 w-4 text-gray-500" />
          <Input
            type="date"
            value={toDate}
            onChange={handleToDateChange}
            className="border-0 p-0 focus:ring-0 bg-transparent"
            placeholder="To date"
          />
        </div>
      </div>
    </div>
  )
}

// Export the main component as default and named export
export { DatePickerWithRange as DateRangePicker }
export default DatePickerWithRange