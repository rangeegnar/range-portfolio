import {hydrateRoot} from 'react-dom/client'
import {Site} from '../components/range/site'
import type {PageName} from '../components/range/publication'
import type {Snapshot} from '../lib/range/sync'
import seed from '../lib/range/seed.json'

const root = document.getElementById('portfolio')!
const page = root.dataset.page as PageName
hydrateRoot(root, <Site page={page} initial={seed as Snapshot}/>)
