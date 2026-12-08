import { createRouter, createWebHashHistory } from 'vue-router'
import MainLayout from '@/layouts/MainLayout.vue'

const list = key => ({
  path: key,
  name: key,
  component: () => import('@/pages/EntityListPage.vue'),
  props: { sheetKey: key }
})

export default createRouter({
  history: createWebHashHistory(),
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    {
      path: '/',
      component: MainLayout,
      children: [
        { path: '', name: 'home', component: () => import('@/pages/HomePage.vue') },
        { path: 'ai-workspace', name: 'aiWorkspace', component: () => import('@/pages/AiWorkspacePage.vue') },
        { path: 'novels', name: 'novels', component: () => import('@/pages/NovelsPage.vue') },
        { path: 'novel/:id', name: 'novel', component: () => import('@/pages/NovelPage.vue'), props: true },
        { path: 'read/:vol/:ch?', name: 'read', component: () => import('@/pages/ReaderPage.vue'), props: true },
        list('islands'),
        list('characters'),
        list('races'),
        list('factions'),
        list('monsters'),
        list('battles'),
        list('facts'),
        list('events'),
        list('conflicts'),
        list('draftDragon'),
        list('draftStory02'),
        list('draftNovelIndex'),
        list('draftMonsters'),
        list('draftDemonRanks'),
        list('draftPowerRanks'),
        list('draftRenIndex'),
        { path: 'draftStory01', redirect: '/draftStory02' },
        // ลิงก์ตรงไปที่ซีน (ตามคู่มือ Draft_Web_Display_Guide): #/scene/NV01-V1-C02-SC01
        { path: 'scene/:id', redirect: to => ({ path: '/draftStoryboards', query: { focus: to.params.id } }) },
        { path: 'draftStoryboards', name: 'draftStoryboards', component: () => import('@/pages/StoryboardPage.vue'), props: { sheetKey: 'draftStoryboards' } },
        { path: 'links', name: 'links', component: () => import('@/pages/LinksPage.vue') },
        { path: 'skills', name: 'skills', component: () => import('@/pages/SkillsPage.vue') },
        { path: 'timeline', name: 'timeline', component: () => import('@/pages/TimelinePage.vue') },
        { path: 'power', name: 'power', component: () => import('@/pages/PowerPage.vue') },
        { path: 'search', name: 'search', component: () => import('@/pages/SearchPage.vue') }
      ]
    },
    { path: '/:pathMatch(.*)*', redirect: '/' }
  ]
})
