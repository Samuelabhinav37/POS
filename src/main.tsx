import { render } from 'preact'
import { App } from './app'
import { startLink } from './link'
import { applyMode } from './mode'
import './styles.css'

applyMode()
startLink()
render(<App />, document.getElementById('app')!)
