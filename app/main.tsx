import {createRoot} from 'react-dom/client'
import Desk from './Desk'
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
createRoot(document.getElementById('root')!).render(<Desk signOutUrl="/logout"/>)
