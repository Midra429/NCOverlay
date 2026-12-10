import type { Icon } from '@midra/nco-utils/types/api/tver/epg/v1'

import { tv } from '@heroui/react'

const programIcon = tv({
  base: [
    'relative -top-[0.5px]',
    'inline-flex items-center justify-center',
    'mr-0.5 size-[calc(1em+3px)]',
    'rounded-xs select-none',
    'text-[calc(1em-1px)] font-normal',
    'text-white dark:text-black',
  ],
  variants: {
    icon: {
      revival: 'bg-blue-500 dark:bg-blue-300',
      new: 'bg-orange-500 dark:bg-orange-300',
      last: 'bg-red-500 dark:bg-red-300',
    },
  },
})

export interface ProgramIconsProps {
  icons: Icon[]
}

export function ProgramIcons({ icons }: ProgramIconsProps) {
  return (
    <>
      {icons.includes('revival') && (
        <span className={programIcon({ icon: 'revival' })} title="再放送">
          再
        </span>
      )}

      {icons.includes('new') && (
        <span className={programIcon({ icon: 'new' })} title="新番組">
          新
        </span>
      )}

      {icons.includes('last') && (
        <span className={programIcon({ icon: 'last' })} title="最終回">
          終
        </span>
      )}
    </>
  )
}
