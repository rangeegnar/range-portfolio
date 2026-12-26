'use client'

import {useSyncExternalStore} from 'react'
import {Moon, Sun} from 'lucide-react'
import {currentTheme, observeTheme, setTheme} from './theme'

export function ThemeSwitch() {
  const dark = useSyncExternalStore(observeTheme, currentTheme, () => 'light') === 'dark'
  return <button type="button" className="theme-toggle" aria-label="夜间模式"
    title={dark ? '切换到日间模式' : '切换到夜间模式'}
    aria-pressed={dark} onClick={() => setTheme(currentTheme() === 'dark' ? 'light' : 'dark')}>
    <Moon className="moon" aria-hidden="true" size={19} strokeWidth={1.7}/>
    <Sun className="sun" aria-hidden="true" size={20} strokeWidth={1.65}/>
  </button>
}
