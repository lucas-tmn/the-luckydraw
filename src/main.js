import Vue from 'vue';
import App from './App.vue';
import { t } from '@/helper/i18n';
import '@/assets/style/fonts.scss';
import '@/assets/style/main.scss';

Vue.config.productionTip = false;
Vue.prototype.$t = t;

new Vue({
  render: h => h(App)
}).$mount('#app');
