import { Show, createSignal, onMount } from 'solid-js';
import { toast } from './Toaster';
import { _t } from '../lib/i18n';

import { APP_NAME, GITHUB_REPO, PROJECT_URL, QQ_GROUP, QQ_GROUP_URL } from '../lib/branding';
import { native } from '../../preload/api/native';

export function Welcome() {

  const welcome = window.DataStore?.get<boolean>('pengu-welcome', true) !== false;
  const [visible, show] = createSignal(welcome);

  const dontShowCheck = (e) => {
    const value = !e.currentTarget.checked;
    window.DataStore?.set('pengu-welcome', value);
  };

  const hide = () => {
    show(false);
  };

  if (!welcome) {
    onMount(() => {
      toast.success(_t('active_status'), {
        position: 'bottom-left',
        duration: 7000
      });
    });
  }



  return (
    <Show when={visible()}>
      <div class="z-10 relative">
        <div class="fixed inset-0 bg-black bg-opacity-50 transition-opacity"></div>
        <div class="fixed inset-0 z-10 overflow-y-auto">
          <div class="flex min-h-full justify-center text-center items-center p-0">
            <div class="relative transform overflow-hidden rounded-lg bg-white text-left shadow-xl transition-all my-8 max-w-lg">
              <div class="bg-white px-4 pt-5 p-6 pb-4">
                <div>
                  <div class="mt-0 text-left">
                    <h3 class="text-base mt-0 font-semibold leading-6 text-gray-900">{APP_NAME}</h3>
                    <div class="mt-2">
                      <div class="text-sm text-black">{_t('welcome_msg')}</div>
                      <div class="flex flex-wrap gap-1 mt-5">
                        <a href={PROJECT_URL} target="_blank" rel="noopener noreferrer" title={GITHUB_REPO} class="opacity-90 hover:opacity-100">
                          <img src={`https://img.shields.io/github/stars/${GITHUB_REPO}?style=flat-square&logo=github`} alt={`GitHub · ${GITHUB_REPO}`} />
                        </a>
                        <a href={QQ_GROUP_URL} target="_blank" rel="noopener noreferrer" title={`QQ群 ${QQ_GROUP}`} class="opacity-90 hover:opacity-100"
                          onClick={(e) => {
                            if (native.OpenQQGroup) {
                              e.preventDefault();
                              native.OpenQQGroup();
                            }
                          }}>
                          <img src={`https://img.shields.io/badge/QQ%E7%BE%A4-${QQ_GROUP}-12B7F5?style=flat-square&logo=tencentqq&logoColor=white`} alt={`QQ群 ${QQ_GROUP}`} />
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div class="bg-gray-50 py-3 flex flex-row justify-between items-center px-6">
                <div class="flex items-center space-x-2">
                  <input type="checkbox" id="TxrO6Gew" onChange={dontShowCheck} class="h-4 w-4 rounded border-gray-300 outline-none" />
                  <label for="TxrO6Gew" class="text-sm font-medium text-gray-700">{_t('dont_show_again')}</label>
                </div>
                <button
                  onClick={hide}
                  type="button"
                  class="uppercase text-sm outline-none border-none bg-gray-300/60 px-3 py-1 text-gray-900 rounded hover:bg-gray-300 cursor-pointer"
                >{_t('okay')}</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Show>
  )
}
