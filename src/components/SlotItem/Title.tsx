import type * as EpgV1 from '@midra/nco-utils/types/api/tver/epg/v1'
import type { StateSlotDetail } from '@/ncoverlay/state'

import { Link, cn } from '@heroui/react'
import { useOverflowDetector } from 'react-detectable-overflow'

import { PROGRAM_FLAG_REGEXP } from '@/constants'

import { ProgramIcons } from '@/components/ProgramIcons'

export interface TitleProps {
  id: StateSlotDetail['info']['id']
  source: StateSlotDetail['info']['source']
  title: StateSlotDetail['info']['title']
  isSearch?: boolean
}

const BASE_URLS: Record<NonNullable<TitleProps['source']>, string> = {
  niconico: 'https://www.nicovideo.jp/watch/',
  syobocal: 'https://cal.syoboi.jp/tid/',
  tver: 'https://tver.jp/series/',
  nhk_timetable: 'https://www.nhk.jp/timetable/130/tv/',
  nhk_chronicle: 'https://www.nhk.or.jp/archives/chronicle/detail/?crnid=',
  nicolog: 'https://nicolog.ecchi.club/nico-live-anime/',
}

export function Title({ id, source, title, isSearch }: TitleProps) {
  const { ref, overflow } = useOverflowDetector()

  const baseUrl = source ? BASE_URLS[source] : BASE_URLS.niconico
  const url = id && encodeURI(baseUrl + id)
  const prefix = title.match(PROGRAM_FLAG_REGEXP)?.[0]
  const icons = [
    prefix?.includes('🈟') && 'new',
    prefix?.includes('🈡') && 'last',
    prefix?.includes('🈞') && 'revival',
  ].filter(Boolean) as EpgV1.Icon[]

  const element = (
    <span
      className={cn(
        'line-clamp-3 font-semibold break-all whitespace-pre-wrap',
        isSearch ? 'text-mini' : 'text-tiny'
      )}
      title={overflow ? title : undefined}
      ref={ref}
    >
      <ProgramIcons icons={icons} />

      <span>{title.replace(PROGRAM_FLAG_REGEXP, '')}</span>
    </span>
  )

  return (
    <div className="flex h-full flex-col justify-start">
      {isSearch || !url ? (
        element
      ) : (
        <Link color="foreground" href={url} isExternal>
          {element}
        </Link>
      )}
    </div>
  )
}
