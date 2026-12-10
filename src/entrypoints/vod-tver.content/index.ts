import type { VodKey } from '@/types/constants'

import { defineContentScript } from '#imports'
import { parse } from '@midra/nco-utils/parse'

import { MATCHES } from '@/constants/matches'
import { logger } from '@/utils/logger'
import { checkVodEnable } from '@/utils/extension/checkVodEnable'
import { ncoApiProxy } from '@/proxy/nco-utils/api/extension'
import { NCOPatcher } from '@/ncoverlay/patcher'

import './style.css'

const EP_PATH_REGEXP = /^\/episodes\/([a-z0-9]+)$/

const vod: VodKey = 'tver'

export default defineContentScript({
  matches: MATCHES[vod],
  runAt: 'document_end',
  main: () => void main(),
})

async function main() {
  if (!(await checkVodEnable(vod))) return

  logger.log('vod', vod)

  const patcher = new NCOPatcher(vod, {
    getInfo: async () => {
      const episodeId = location.pathname.match(EP_PATH_REGEXP)?.[1]

      if (!episodeId) {
        return null
      }

      const episodesV2 = await ncoApiProxy.tver.episodesV2(episodeId)

      logger.log('tver.episodesV2', episodesV2)

      if (!episodesV2) {
        return null
      }

      const { episode, season, series } = episodesV2

      if (season.title === 'ダイジェスト・予告') {
        return null
      }

      let workTitle = series.title

      const titleSeason = parse(`${series.title} #0`).season
      if (
        !titleSeason &&
        season.title !== '本編' &&
        !series.title.includes(season.title)
      ) {
        workTitle += ' ' + season.title
      }

      let episodeTitle = episode.title

      const parsedEp = parse(`タイトル ${episode.title}`)
      if (parsedEp.isSingleEpisode && !parsedEp.episode) {
        episodeTitle = `第${episode.index_no}話 ` + episodeTitle
      }

      const duration = episode.duration

      logger.log('workTitle', workTitle)
      logger.log('episodeTitle', episodeTitle)
      logger.log('duration', duration)

      return workTitle
        ? {
            input: `${workTitle} ${episodeTitle}`,
            duration,
          }
        : null
    },
    appendCanvas: (video, canvas) => {
      video.insertAdjacentElement('afterend', canvas)
    },
  })

  const obs_config: MutationObserverInit = {
    childList: true,
    subtree: true,
  }
  const obs = new MutationObserver(async () => {
    obs.disconnect()

    if (patcher.nco) {
      if (!patcher.nco.video.checkVisibility()) {
        await patcher.dispose()
      }
    } else {
      if (location.pathname.startsWith('/episodes/')) {
        const video = document.body.querySelector<HTMLVideoElement>(
          'div[class*="_videoContainer_"] .video-js > video.vjs-tech[src]'
        )

        if (video) {
          await patcher.setVideo(video)
        }
      }
    }

    obs.observe(document.body, obs_config)
  })

  obs.observe(document.body, obs_config)
}
