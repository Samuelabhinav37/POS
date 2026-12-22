import { render } from 'preact'
import { App } from './app'
import { startFaults } from './faults'
import { startLink } from './link'
import { applyMode } from './mode'
import { Safe } from './ui'
import './styles.css'

startFaults()
applyMode()
startLink()
render(<Safe whole onBack={() => location.reload()}><App /></Safe>, document.getElementById('app')!)
