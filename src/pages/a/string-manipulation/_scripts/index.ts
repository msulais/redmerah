import { BrConfig, BrElement, Router, State } from '@biru/biru-ui'
import { APP_STRING_MANIPULATION } from '@/constants/apps.js'
import { initDatabase } from './core/database.js'
import { isToolId, ToolId } from './shared/tools.js'
import { createAppState } from './state/app-state.js'
import { createAppBar } from './ui/app-bar.js'
import { createInputPanel } from './ui/input-panel.js'
import { createMobileDrawer, createNavigationContent } from './ui/navigation.js'
import { createToolPanel } from './ui/tool-panel.js'
import * as Styles from '../_styles/styles.enum.js'

function main(): void {
	const root = document.getElementById('app')
	if (!root) {
		return
	}

	const router = new Router({ mode: Router.Mode.Browser })
	const initialParam = router.searchParams.value.get('tool')
	const hasUrlTool = isToolId(initialParam)
	const initialTool: ToolId = hasUrlTool ? initialParam : ToolId.Uppercase
	const state = createAppState(initialTool)

	initDatabase(state, { hasUrlTool })

	State.effect(() => {
		const param = router.searchParams.value.get('tool')
		if (isToolId(param) && param !== state.activeTool.value) {
			state.activeTool.set(param)
		}
	})

	function selectTool(id: ToolId): void {
		if (state.activeTool.value === id) {
			return
		}
		state.activeTool.set(id)
		router.setSearchParams({ tool: id }, { merge: true, replace: false })
	}

	let app: BrConfig | undefined
	const getTransitionDuration = (ms?: number): number => app?.transitionDuration(ms) ?? 0

	app = new BrConfig({
		className: Styles.AppRoot,
		theme: state.theme,
		animation: state.animation,
		background: true,
		accent: APP_STRING_MANIPULATION.color,
	}, [
		createAppBar(state),
		new BrElement('div', { className: Styles.AppShell }, [
			new BrElement('aside', { className: Styles.AppSidebar }, [
				createNavigationContent(state, selectTool),
			]),
			new BrElement('main', { className: Styles.AppMain }, [
				createInputPanel(state, selectTool),
				createToolPanel(state, getTransitionDuration),
			]),
		]),
		createMobileDrawer(state, selectTool),
	])

	root.replaceChildren(app.element())
}

main()
