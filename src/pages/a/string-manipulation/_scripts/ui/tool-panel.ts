import {
	BrCard,
	BrElement,
	BrFor,
	BrFragment,
	BrIf,
	BrSwitch,
	BrTooltip,
	State,
} from '@biru/biru-ui'
import * as Styles from '../../_styles/styles.enum.js'
import { getToolDefinition, ToolId } from '../shared/tools.js'
import type { AppState } from '../state/app-state.js'
import {
	createCamelcasePanel,
	createKebabcasePanel,
	createLowercasePanel,
	createPascalcasePanel,
	createSentencecasePanel,
	createSnakecasePanel,
	createTitlecasePanel,
	createTogglecasePanel,
	createUppercasePanel,
} from './panels/case-panels.js'
import {
	createBase64Panel,
	createPadendPanel,
	createPadstartPanel,
	createRepeatPanel,
	createReplacePanel,
	createSplitPanel,
	createSubstringPanel,
} from './panels/edit-panels.js'
import {
	createFindindexPanel,
	createFindPanel,
	createLocaleComparePanel,
} from './panels/search-panels.js'
import {
	createCharcodePanel,
	createCharsPanel,
	createLinePanel,
	createWellformedPanel,
	createWidthPanel,
	createWordsPanel,
} from './panels/inspect-panels.js'

function renderToolBody(id: ToolId, state: AppState): BrFragment {
	switch (id) {
	case ToolId.Uppercase:
		return createUppercasePanel(state)
	case ToolId.Lowercase:
		return createLowercasePanel(state)
	case ToolId.Togglecase:
		return createTogglecasePanel(state)
	case ToolId.Sentencecase:
		return createSentencecasePanel(state)
	case ToolId.Titlecase:
		return createTitlecasePanel(state)
	case ToolId.Snakecase:
		return createSnakecasePanel(state)
	case ToolId.Kebabcase:
		return createKebabcasePanel(state)
	case ToolId.Pascalcase:
		return createPascalcasePanel(state)
	case ToolId.Camelcase:
		return createCamelcasePanel(state)
	case ToolId.Split:
		return createSplitPanel(state)
	case ToolId.Replace:
		return createReplacePanel(state)
	case ToolId.Base64:
		return createBase64Panel(state)
	case ToolId.Repeat:
		return createRepeatPanel(state)
	case ToolId.Substring:
		return createSubstringPanel(state)
	case ToolId.Padstart:
		return createPadstartPanel(state)
	case ToolId.Padend:
		return createPadendPanel(state)
	case ToolId.Find:
		return createFindPanel(state)
	case ToolId.Findindex:
		return createFindindexPanel(state)
	case ToolId.LocaleCompare:
		return createLocaleComparePanel(state)
	case ToolId.Words:
		return createWordsPanel(state)
	case ToolId.Chars:
		return createCharsPanel(state)
	case ToolId.Line:
		return createLinePanel(state)
	case ToolId.Width:
		return createWidthPanel(state)
	case ToolId.Charcode:
		return createCharcodePanel(state)
	case ToolId.Wellformed:
		return createWellformedPanel(state)
	}
}

const TOOLS_WITH_STRING_PARAMS = new Set<ToolId>([
	ToolId.Replace,
	ToolId.Split,
	ToolId.Repeat,
	ToolId.Padstart,
	ToolId.Padend,
	ToolId.Find,
	ToolId.Findindex,
	ToolId.LocaleCompare,
	ToolId.Charcode,
])

/** Creates the active tool card that dynamically mounts the selected tool's panel with transition. */
export function createToolPanel(
	state: AppState,
	getTransitionDuration: (ms?: number) => number
): BrCard {
	const currentDef = State.computed(() => getToolDefinition(state.activeTool.value))
	const activeList = State.computed(() => [state.activeTool.value])
	const hasStringParams = State.computed(() => (
		TOOLS_WITH_STRING_PARAMS.has(state.activeTool.value)
	))

	let unsubscribe: (() => void) | undefined
	let activeAnimation: Animation | undefined

	return new BrCard({
		className: Styles.ToolCard,
		onCreate: ref => {
			unsubscribe = state.activeTool.subscribe(() => {
				activeAnimation?.cancel()
				const duration = getTransitionDuration(500)
				if (duration <= 0) {
					return
				}
				const easing = getComputedStyle(ref)
					.getPropertyValue('--br-config-transition-spring')
					.trim() || 'cubic-bezier(.25, 0, 0, 1)'
				activeAnimation = ref.animate(
					{
						opacity: [0, 1],
						scale: [0.9, 1],
					},
					{ duration, easing }
				)
			})
		},
		onRemove: () => {
			activeAnimation?.cancel()
			activeAnimation = undefined
			unsubscribe?.()
			unsubscribe = undefined
		},
	}, [
		new BrElement('header', { className: Styles.ToolHeader }, [
			new BrElement('div', { className: Styles.PanelHeader }, [
				new BrElement('h2', { className: Styles.CardTitle }, [
					State.computed(() => currentDef.value.label),
				]),
				new BrIf(hasStringParams, {}, [
					new BrTooltip({
						content: 'Parse JS escapes in parameter inputs (\\n, \\t, \\xHH, \\uHHHH, \\u{...})',
					}, [
						new BrSwitch({ checked: state.paramEscapes }, ['JS escapes']),
					]),
				]),
			]),
			new BrElement('p', { className: Styles.ToolDescription }, [
				State.computed(() => currentDef.value.description),
			]),
		]),
		new BrElement('div', { className: Styles.ToolBody }, [
			new BrFor(activeList, { key: id => id }, id => renderToolBody(id.value, state)),
		]),
	])
}
