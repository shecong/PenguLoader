import { useI18n } from '~/lib/i18n'
import { Component } from 'solid-js'
import { Button } from '../ui/Button'
import { DiscordIcon, LinkIcon } from '../Icons'
import { Config } from '~/lib/config'
import { shell } from '@tauri-apps/api'

const links = {
  home: 'https://pengu.lol',
  discord: 'https://chat.pengu.lol/'
}

export const TabAbout: Component = () => {
  const i18n = useI18n()
  return (
    <div>
      <div class="flex flex-col space-y-4">
        <p class="text-base font-semibold leading-none text-neutral-300">Pengu Loader v{window.appVersion}</p>
        <div class="flex items-center space-x-4 text-neutral-200">
          <Button variant="outline" size="sm" class="flex items-center gap-x-2" onClick={() => shell.open(links.home)}><LinkIcon size={16} />{i18n.t('homepage')}</Button>
          <Button variant="outline" size="sm" class="flex items-center gap-x-2" onClick={() => shell.open(links.discord)}><DiscordIcon size={16} />{i18n.t('community')}</Button>
          <Button variant="outline" size="sm" class="flex items-center gap-x-2" onClick={() => shell.open(Config.basePath('..'))}><LinkIcon size={16} />本地源码</Button>
        </div>
      </div>
    </div>
  )
}
