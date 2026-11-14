import { useI18n } from '~/lib/i18n'
import { Component } from 'solid-js'
import { LoaderIcon } from '~/components/Icons'

export const SplashPage: Component = () => {
  const i18n = useI18n()
  return (
    <div class="flex justify-center items-center h-screen">
      <div class="flex flex-col items-center gap-4">
        <img class="size-32 rounded-full pointer-events-none" src="/pengu-xl.jpg" />
        {/* <h2 class="text-3xl font-semibold text-white">Pengu Loader</h2> */}
        <p class="text-lg text-slate-200 flex items-center">
          ✨ {i18n.t('splash_tagline')}
        </p>
        <span class="animate-spin">
          <LoaderIcon thickness={1} />
        </span>
      </div>
    </div>
  )
}