import {hydrateRoot} from 'react-dom/client'
import {Site} from '../components/range/site'
import type {PageName} from '../components/range/routes'
import type {Snapshot} from '../lib/range/sync'
import seed from '../lib/range/seed.json'

const root = document.getElementById('portfolio')!
const page = root.dataset.page as PageName
const lang = document.documentElement.lang === 'en' ? 'en' : 'zh'
hydrateRoot(root, <Site page={page} lang={lang} initial={seed as Snapshot}/>)
