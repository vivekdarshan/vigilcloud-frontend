'use client'

import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Search } from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

/** Filters live in the URL, so a view can be bookmarked or shared. */
export function useUrlFilters() {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  return {
    value: (name: string) => params.get(name) ?? '',
    page: Math.max(1, Math.floor(Number(params.get('page'))) || 1),
    set: (changes: Record<string, string>) => {
      const next = new URLSearchParams(params)
      next.delete('page') // a new filter starts from the first page
      for (const [key, value] of Object.entries(changes)) {
        if (value) next.set(key, value)
        else next.delete(key)
      }
      router.replace(`${pathname}?${next}`, { scroll: false })
    },
    clear: () => router.replace(pathname),
  }
}

export function Pager({
  page,
  pageSize,
  total,
  noun,
  onChange,
}: {
  page: number
  pageSize: number
  total: number
  noun: string
  onChange: (page: number) => void
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  return (
    <div className='text-muted-foreground flex items-center justify-between border-t px-6 py-3 text-sm'>
      <span>
        {total === 1 ? `1 ${noun}` : `${total.toLocaleString()} ${noun}s`}
      </span>
      <div className='flex items-center gap-2'>
        Page {page} of {pages}
        <Button
          variant='outline'
          size='icon'
          aria-label='Previous page'
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
        >
          <ChevronLeft />
        </Button>
        <Button
          variant='outline'
          size='icon'
          aria-label='Next page'
          disabled={page >= pages}
          onClick={() => onChange(page + 1)}
        >
          <ChevronRight />
        </Button>
      </div>
    </div>
  )
}

export function SearchBox({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (value: string) => void
}) {
  const [text, setText] = useState(value)
  useEffect(() => {
    if (text.trim() === value) return
    const timer = setTimeout(() => onChange(text.trim()), 400)
    return () => clearTimeout(timer)
  })
  return (
    <div className='relative w-full sm:w-64'>
      <Search
        className='text-muted-foreground absolute start-2.5 top-2.5 size-4'
        aria-hidden
      />
      <Input
        type='search'
        aria-label={label}
        placeholder={label}
        className='ps-8'
        maxLength={200}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
    </div>
  )
}

const ANY = 'any' // a select option can't have an empty value

export function Filter({
  label,
  anyLabel = `${label}: any`,
  value,
  options,
  onChange,
}: {
  label: string
  anyLabel?: string
  value: string
  options: [value: string, label: string][]
  onChange: (value: string) => void
}) {
  // Keep a value from the URL visible even if nothing has it any more
  const known = !value || options.some(([v]) => v === value)
  return (
    <Select
      value={value || ANY}
      onValueChange={(v) => onChange(v === ANY ? '' : v)}
    >
      <SelectTrigger aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ANY}>{anyLabel}</SelectItem>
        {!known && <SelectItem value={value}>{value}</SelectItem>}
        {options.map(([v, text]) => (
          <SelectItem key={v} value={v}>
            {text}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
