import { render } from 'preact'
import { App } from './app'
import { applyMode } from './mode'
import './styles.css'

applyMode()
render(<App />, document.getElementById('app')!)
