import { Component, createSignal, onMount, Show } from 'solid-js'
import { dialog } from '@tauri-apps/api'
import { Config, useConfig } from '~/lib/config'
import { LeagueClient } from '~/lib/league-client'
import { CheckOption, OptionSet, RadioOption } from './templates'
import { ActivationMode, CoreModule } from '~/lib/core-module'
import { Startup } from '~/lib/startup'
import { ComboBox } from '../ui'
import { useI18n } from '~/lib/i18n'

const LaunchSettings: Component = () => {
  const i18n = useI18n()
  const [startup, setSatrtup] = createSignal(false)

  const toggleStartup = async () => {
    let enable = !await Startup.isEnabled()
    await Startup.setEnable(enable)
    setSatrtup(enable)
  }

  onMount(async () => {
    setSatrtup(await Startup.isEnabled())
  })

  return (
    <OptionSet name={i18n.t('launch_settings')}>
      <CheckOption
        caption={i18n.t('run_startup')}
        message={i18n.t('run_startup_desc')}
        checked={startup()}
        onClick={toggleStartup}
      />
    </OptionSet>
  )
}

export const TabPengu: Component = () => {

  const { app } = useConfig()
  const i18n = useI18n()

  const selectLanguage = async (id: string) => {
    i18n.switchTo(id)
    await app.language(id)
  }

  const changePluginsDir = async () => {
    const dir = await dialog.open({
      title: i18n.t('select_plugins_folder'),
      directory: true,
      defaultPath: Config.basePath(),
    })

    if (typeof dir === 'string') {
      await app.plugins_dir(dir)
    }
  }

  const setActivationMode = async (mode: ActivationMode) => {
    if (await CoreModule.isActivated()) {
      await dialog.message(i18n.t('deactivate_warning'), { type: 'warning', title: i18n.t('warning'), okLabel: i18n.t('ok') })
    } else {
      await app.activation_mode(mode)
    }
  }

  const changeLeagueDir = async () => {
    const dir = await dialog.open({
      directory: true
    })

    if (typeof dir === 'string') {
      if (await LeagueClient.validateDir(dir)) {
        await app.league_dir(dir)
      } else {
        await dialog.message(i18n.t('invalid_path'), { type: 'warning', title: i18n.t('warning'), okLabel: i18n.t('ok') })
      }
    }
  }

  return (
    <div class="space-y-4">

      <OptionSet name={i18n.t('choose_lang')}>
        <ComboBox items={i18n.languages} selected={app.language()} onSelect={selectLanguage} />
      </OptionSet>

      <OptionSet name={i18n.t('plugins_folder')}>
        <span
          class="block text-base text-neutral-200 px-3 py-1 hover:bg-neutral-400/20 rounded-md"
          onClick={changePluginsDir}>
          {app.plugins_dir() || './plugins'}
        </span>
      </OptionSet>

      <Show when={!window.isMac}>
        <OptionSet name={i18n.t('league_location')} disabled={app.activation_mode() === ActivationMode.Universal}>
          <span
            class="block text-base text-neutral-200 px-3 py-1 hover:bg-neutral-400/20 rounded-md"
            onClick={changeLeagueDir}>
            {app.league_dir() || i18n.t('not_selected')}
          </span>
        </OptionSet>
      </Show>

      <Show when={window.isMac}>
        <LaunchSettings />
      </Show>

      <OptionSet name={i18n.t('activation_mode')}>
        <Show when={!window.isMac}>
          <RadioOption
            caption={i18n.t('universal')}
            message={i18n.t('universal_desc')}
            checked={app.activation_mode() === ActivationMode.Universal}
            onClick={() => setActivationMode(ActivationMode.Universal)}
          />
          <RadioOption
            caption={i18n.t('targeted')}
            message={i18n.t('targeted_desc')}
            checked={app.activation_mode() === ActivationMode.Targeted}
            onClick={() => setActivationMode(ActivationMode.Targeted)}
          />
        </Show>
        <Show when={window.isMac}>
          <RadioOption
            caption={i18n.t('on_demand')}
            message={i18n.t('on_demand_desc')}
            disabled
            checked
          />
        </Show>
      </OptionSet>

    </div>
  )
}
