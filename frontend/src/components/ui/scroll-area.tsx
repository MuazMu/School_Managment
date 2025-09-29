import * as React from 'react'
import { cn } from '@/lib/utils'

interface ScrollAreaProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode
  orientation?: 'vertical' | 'horizontal' | 'both'
  scrollHideDelay?: number
}

export function ScrollArea({
  children,
  className,
  orientation = 'vertical',
  scrollHideDelay = 600,
  ...props
}: ScrollAreaProps) {
  const [isScrolling, setIsScrolling] = React.useState(false)
  const scrollTimeoutRef = React.useRef<NodeJS.Timeout>()
  const scrollAreaRef = React.useRef<HTMLDivElement>(null)

  const handleScroll = React.useCallback(() => {
    setIsScrolling(true)

    // Clear existing timeout
    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current)
    }

    // Set new timeout to hide scrollbar
    scrollTimeoutRef.current = setTimeout(() => {
      setIsScrolling(false)
    }, scrollHideDelay)
  }, [scrollHideDelay])

  React.useEffect(() => {
    return () => {
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current)
      }
    }
  }, [])

  const getScrollbarClasses = () => {
    const baseClasses = 'scrollbar-thin transition-opacity duration-300'
    const visibilityClasses = isScrolling ? 'scrollbar-thumb-gray-400' : 'scrollbar-thumb-transparent'

    switch (orientation) {
      case 'horizontal':
        return `${baseClasses} overflow-x-auto overflow-y-hidden ${visibilityClasses} scrollbar-track-transparent hover:scrollbar-thumb-gray-400`
      case 'both':
        return `${baseClasses} overflow-auto ${visibilityClasses} scrollbar-track-transparent hover:scrollbar-thumb-gray-400`
      default:
        return `${baseClasses} overflow-y-auto overflow-x-hidden ${visibilityClasses} scrollbar-track-transparent hover:scrollbar-thumb-gray-400`
    }
  }

  return (
    <div
      ref={scrollAreaRef}
      className={cn(
        'relative overflow-hidden',
        getScrollbarClasses(),
        className
      )}
      onScroll={handleScroll}
      {...props}
    >
      {children}
    </div>
  )
}

// Scroll Bar component for more granular control
interface ScrollBarProps extends React.HTMLAttributes<HTMLDivElement> {
  orientation?: 'vertical' | 'horizontal'
}

export function ScrollBar({
  className,
  orientation = 'vertical',
  ...props
}: ScrollBarProps) {
  return (
    <div
      className={cn(
        'flex touch-none select-none transition-colors',
        orientation === 'vertical'
          ? 'h-full w-2.5 border-l border-l-transparent p-[1px]'
          : 'h-2.5 w-full border-t border-t-transparent p-[1px]',
        className
      )}
      {...props}
    >
      <div
        className={cn(
          'relative flex-1 rounded-full bg-gray-300',
          orientation === 'vertical' ? 'w-full' : 'h-full'
        )}
      />
    </div>
  )
}

// Custom hook for scroll area functionality
export function useScrollArea() {
  const [isAtTop, setIsAtTop] = React.useState(true)
  const [isAtBottom, setIsAtBottom] = React.useState(false)
  const [isAtLeft, setIsAtLeft] = React.useState(true)
  const [isAtRight, setIsAtRight] = React.useState(false)

  const scrollAreaRef = React.useRef<HTMLDivElement>(null)

  const checkScrollPosition = React.useCallback(() => {
    const element = scrollAreaRef.current
    if (!element) return

    const { scrollTop, scrollHeight, clientHeight, scrollLeft, scrollWidth, clientWidth } = element

    setIsAtTop(scrollTop === 0)
    setIsAtBottom(scrollTop + clientHeight >= scrollHeight - 1)
    setIsAtLeft(scrollLeft === 0)
    setIsAtRight(scrollLeft + clientWidth >= scrollWidth - 1)
  }, [])

  const scrollToTop = React.useCallback(() => {
    scrollAreaRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  const scrollToBottom = React.useCallback(() => {
    const element = scrollAreaRef.current
    if (element) {
      element.scrollTo({ top: element.scrollHeight, behavior: 'smooth' })
    }
  }, [])

  const scrollToLeft = React.useCallback(() => {
    scrollAreaRef.current?.scrollTo({ left: 0, behavior: 'smooth' })
  }, [])

  const scrollToRight = React.useCallback(() => {
    const element = scrollAreaRef.current
    if (element) {
      element.scrollTo({ left: element.scrollWidth, behavior: 'smooth' })
    }
  }, [])

  React.useEffect(() => {
    const element = scrollAreaRef.current
    if (!element) return

    const handleScroll = () => {
      checkScrollPosition()
    }

    element.addEventListener('scroll', handleScroll)
    // Check initial position
    checkScrollPosition()

    return () => {
      element.removeEventListener('scroll', handleScroll)
    }
  }, [checkScrollPosition])

  return {
    scrollAreaRef,
    isAtTop,
    isAtBottom,
    isAtLeft,
    isAtRight,
    scrollToTop,
    scrollToBottom,
    scrollToLeft,
    scrollToRight,
    checkScrollPosition
  }
}

// Viewport component for content
interface ScrollAreaViewportProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode
}

export function ScrollAreaViewport({
  children,
  className,
  ...props
}: ScrollAreaViewportProps) {
  return (
    <div
      className={cn('h-full w-full rounded-[inherit]', className)}
      {...props}
    >
      {children}
    </div>
  )
}

// Export all components
export { ScrollArea as default }