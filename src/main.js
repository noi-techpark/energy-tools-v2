// SPDX-FileCopyrightText: 2025 2025 2024 NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { createApp } from 'vue'

// Vuetify
import 'vuetify/styles'
import '@mdi/font/css/materialdesignicons.css'
import { createVuetify } from 'vuetify'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'

// Router
import router from './router';

// Vue-cal
import VueCal from 'vue-cal'
import 'vue-cal/dist/vuecal.css'

// Components
import App from './App.vue'

const vuetify = createVuetify({
  directives,
  components: {
    VueCal,
    ...components
  },
  icons: {
    iconfont: 'mdi',
  },
})

createApp(App).use(vuetify).use(router).mount('#app')