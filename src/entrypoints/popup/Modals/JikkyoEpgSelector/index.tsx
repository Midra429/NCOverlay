import type { EPGV1Params } from '@midra/nco-utils/api/services/tver/epg/v1'
import type { TVerChannelId } from '@midra/nco-utils/types/api/constants'
import type * as EpgV1 from '@midra/nco-utils/types/api/tver/epg/v1'

import { useEffect, useState } from 'react'
import { Button, Divider } from '@heroui/react'
import {
  CalendarDaysIcon,
  ChevronRightIcon,
  Tv2Icon,
  XIcon,
} from 'lucide-react'
import { tverJikkyoChIdMap } from '@midra/nco-utils/api/constants'
import { zeroPadding } from '@midra/nco-utils/common/zeroPadding'
import { normalize } from '@midra/nco-utils/parse/libs/normalize'

import { ncoApiProxy } from '@/proxy/nco-utils/api/extension'

import { Modal } from '@/components/Modal'
import { Select, SelectItem } from '@/components/Select'

import { TverEpg } from './TverEpg'

export interface EpgProgram {
  title: string
  description?: string
  startAt: number
  endAt: number
  icons: EpgV1.Program['icons']
  genre: EpgV1.Program['ipg_genre_id']
  isDisabled?: boolean
}

export interface EpgContent {
  tverChId: TVerChannelId
  programs: EpgProgram[]
}

export interface EpgGenre
  extends Record<
    EpgV1.GenreColor['ipg_genre_id'],
    {
      name: EpgV1.GenreColor['name']
      color: EpgV1.GenreColor['color']
    }
  > {}

export interface EPGData {
  date: [start: number, end: number]
  contents: EpgContent[]
  genre: EpgGenre
}

export interface JikkyoEpgSelectorProps {
  isOpen: boolean
  onOpenChange: () => void
}

export function JikkyoEpgSelector({
  isOpen,
  onOpenChange,
}: JikkyoEpgSelectorProps) {
  const [isLoading, setIsLoading] = useState(false)

  const [date, setDate] = useState<EpgV1.Epg['date']>()
  const [type, setType] = useState<EpgV1.Type>('ota')
  const [viewableDates, setViewableDates] = useState<
    EpgV1.Epg['viewable_dates']
  >([])
  const [epgData, setEpgData] = useState<EPGData | null>(null)

  async function epgV1(params: EPGV1Params) {
    setIsLoading(true)

    const result = await ncoApiProxy.tver.epgV1(params)

    if (result) {
      const currentTime = Date.now()

      const viewableDates = result.viewable_dates.filter((date) => {
        return new Date(`${date} 05:00:00`).getTime() <= currentTime
      })

      const start = new Date(`${result.date} 05:00:00`).getTime() / 1000
      const end = start + 86400

      const contents: EpgContent[] = result.broadcasters
        .filter(({ broadcaster }) => {
          return tverJikkyoChIdMap.get(broadcaster.id)
        })
        .map(({ broadcaster, programs }) => {
          return {
            tverChId: broadcaster.id,
            programs: programs.flatMap((program) => {
              const title = program.series_title || normalize(program.title)
              const description =
                program.series_title && normalize(program.title)

              return {
                title,
                description,
                startAt: new Date(program.start_at).getTime() / 1000,
                endAt: new Date(program.end_at).getTime() / 1000,
                icons: program.icons,
                genre: program.ipg_genre_id,
              } satisfies EpgProgram
            }),
          } satisfies EpgContent
        })

      const genre = Object.fromEntries(
        result.genre_colors.map((val) => {
          return [
            val.ipg_genre_id,
            {
              name: val.name,
              color: val.color,
            },
          ]
        })
      ) as EpgGenre

      setDate(result.date)
      setType(result.type)
      setViewableDates(viewableDates)
      setEpgData({
        date: [start, end],
        contents,
        genre,
      })
    } else {
      setDate(undefined)
      setType('ota')
      setViewableDates([])
      setEpgData(null)
    }

    setIsLoading(false)
  }

  useEffect(() => {
    if (!isOpen || isLoading || epgData) return

    // 5時スタートなので、5時間分マイナス
    const currentDate = new Date(Date.now() - 5 * 60 * 60 * 1000)

    const date = [
      currentDate.getFullYear(),
      zeroPadding(currentDate.getMonth() + 1, 2),
      zeroPadding(currentDate.getDate(), 2),
    ].join('-')

    epgV1({ date, type })
  }, [isOpen])

  return (
    <Modal
      fullWidth
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      header={
        <div className="flex flex-row items-center gap-0.5">
          <span>追加</span>
          <ChevronRightIcon className="size-5 opacity-50" />
          <span>ニコニコ実況 過去ログ (番組表)</span>
        </div>
      }
      headerEndContent={
        <>
          <Divider orientation="vertical" />

          <Select
            classNames={{
              label: 'hidden',
              mainWrapper: 'min-w-44 shrink-0',
            }}
            size="sm"
            label="日付"
            labelPlacement="outside-left"
            startContent={<CalendarDaysIcon className="size-4" />}
            selectedKeys={date && [date]}
            onSelectionChange={([key]) => {
              const date = key as EpgV1.Epg['date'] | undefined

              if (date) {
                setDate(date)
                epgV1({ date, type })
              }
            }}
          >
            {viewableDates.map((date) => {
              const dow = ['日', '月', '火', '水', '木', '金', '土'][
                new Date(date).getDay()
              ]

              return (
                <SelectItem
                  key={date}
                >{`${date.replaceAll('-', '/')}(${dow})`}</SelectItem>
              )
            })}
          </Select>

          <Select
            classNames={{
              label: 'hidden',
              mainWrapper: 'min-w-32 shrink-0',
            }}
            size="sm"
            label="チャンネル"
            labelPlacement="outside-left"
            startContent={<Tv2Icon className="size-4" />}
            selectedKeys={[type]}
            onSelectionChange={([key]) => {
              const type = key as EpgV1.Type | undefined

              if (type) {
                setType(type)
                epgV1({ date, type })
              }
            }}
          >
            <SelectItem key="ota">地デジ</SelectItem>
            <SelectItem key="bs">BS</SelectItem>
          </Select>

          <Divider orientation="vertical" />

          <Button
            className="shrink-0"
            size="sm"
            variant="flat"
            isIconOnly
            onPress={onOpenChange}
          >
            <XIcon className="size-4" />
          </Button>
        </>
      }
      footer={false}
    >
      <TverEpg data={epgData} isLoading={isLoading} />
    </Modal>
  )
}
