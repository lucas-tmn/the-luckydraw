import Vue from 'vue';
import { t } from './i18n';

// Shared state for toasts and confirm dialogs.
export const ui = Vue.observable({ toasts: [], dialog: null });

let seq = 0;

export function toast(message, type = 'info', ms = 3000) {
  const id = ++seq;
  ui.toasts.push({ id, message, type });
  setTimeout(() => {
    const i = ui.toasts.findIndex(t => t.id === id);
    if (i > -1) ui.toasts.splice(i, 1);
  }, ms);
}

export function confirmDialog(opts) {
  const o = Object.assign(
    {
      title: t('confirm'),
      message: '',
      okText: t('ok'),
      cancelText: t('cancel'),
      danger: false
    },
    opts
  );
  return new Promise(resolve => {
    ui.dialog = Object.assign({}, o, {
      resolve: v => {
        ui.dialog = null;
        resolve(v);
      }
    });
  });
}
