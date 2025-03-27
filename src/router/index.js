// SPDX-FileCopyrightText: 2025 2025 2024 NOI Techpark <digital@noi.bz.it>
//
// SPDX-License-Identifier: AGPL-3.0-or-later

import { createMemoryHistory, createRouter } from 'vue-router'

import WeeklyEvents from '../views/WeeklyEvents.vue'
import Home from '../views/Home.vue'

const routes = [
  { path: '/', component: Home },
  { path: '/weeklyEvents', component: WeeklyEvents },
]

const router = createRouter({
  history: createMemoryHistory(),
  routes,
})

export default router