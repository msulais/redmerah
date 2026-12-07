import {
	BrButton,
	BrCard,
	BrElement,
	BrIcon,
	BrMultiLineInput,
	BrSnackBar,
	BrSwitch,
	BrTooltip,
	Icons,
	InputVariant,
	State,
} from '@biru/biru-ui'
import {
	analyzeChars,
	analyzeLines,
	analyzeWords,
	checkWellFormed,
	measureStringWidth,
} from '../core/inspect.js'
import { ToolId } from '../shared/tools.js'
import * as Styles from '../../_styles/styles.enum.js'
import { SAMPLE_TEXT } from '../state/app-state.js'
import type { AppState } from '../state/app-state.js'
import { createErrorBanner } from './panels/shared.js'

/** Creates the persistent source input card with history controls and live stats strip. */
export function createInputPanel(
	state: AppState,
	onSelectTool: (id: ToolId) => void
): BrCard {
	const charStats = State.computed(() => analyzeChars(state.inputText.value))
	const wordStats = State.computed(() => analyzeWords(state.inputText.value))
	const lineStats = State.computed(() => analyzeLines(state.inputText.value))
	const widthStats = State.computed(() => measureStringWidth(state.inputText.value))
	const wellFormed = State.computed(() => checkWellFormed(state.inputText.value))

	const statButton = (
		label: string,
		value: State<string>,
		target: ToolId,
		isWarning?: State<boolean>
	) => new BrButton({
		className: Styles.StatPill,
		variant: [BrButton.Variant.Tonal],
		attributes: {
			'aria-current': State.computed(() => (
				state.activeTool.value === target ? 'true' : undefined
			)),
			'aria-invalid': isWarning
				? State.computed(() => (isWarning.value ? 'true' : undefined))
				: undefined,
		},
		events: {
			click: () => {
				onSelectTool(target)
			},
		},
	}, [
		new BrElement('span', { className: Styles.StatLabel }, [label]),
		new BrElement('strong', { className: Styles.StatValue }, [value]),
	])

	const actions = new BrElement('div', { className: Styles.PanelActions }, [
		new BrTooltip({
			content: 'Parse JS string escapes (\\n, \\t, \\xHH, \\uHHHH, \\u{...})',
		}, [
			new BrSwitch({ checked: state.parseEscapes }, ['JS escapes']),
		]),
		new BrButton({
			variant: [BrButton.Variant.Tonal],
			events: {
				click: async () => {
					try {
						const text = await navigator.clipboard.readText()
						state.replaceInputWithHistory(text, { raw: true })
						state.showToast('Pasted from clipboard')
					}
					catch {
						state.showToast('Clipboard read denied', BrSnackBar.Variant.Error)
					}
				},
			},
		}, [new BrIcon(Icons.ContentPaste), 'Paste']),
		new BrButton({
			variant: [BrButton.Variant.Tonal],
			events: {
				click: () => {
					state.replaceInputWithHistory(SAMPLE_TEXT, { raw: true })
				},
			},
		}, ['Sample']),
		new BrTooltip({ content: 'Undo' }, [
			new BrButton({
				variant: [BrButton.Variant.Icon],
				disabled: State.computed(() => !state.canUndo.value),
				attributes: { 'aria-label': 'Undo input change' },
				events: {
					click: () => {
						state.undoInput()
					},
				},
			}, [new BrIcon(Icons.Undo)]),
		]),
		new BrTooltip({ content: 'Redo' }, [
			new BrButton({
				variant: [BrButton.Variant.Icon],
				disabled: State.computed(() => !state.canRedo.value),
				attributes: { 'aria-label': 'Redo input change' },
				events: {
					click: () => {
						state.redoInput()
					},
				},
			}, [new BrIcon(Icons.Redo)]),
		]),
		new BrTooltip({ content: 'Clear' }, [
			new BrButton({
				variant: [BrButton.Variant.Icon],
				disabled: State.computed(() => state.rawInput.value.length === 0),
				attributes: { 'aria-label': 'Clear input' },
				events: {
					click: () => {
						state.replaceInputWithHistory('', { raw: true })
					},
				},
			}, [new BrIcon(Icons.Delete)]),
		]),
	])

	const inputArea = new BrMultiLineInput({
		value: state.rawInput,
		placeholder: State.computed<string>(() => (
			state.parseEscapes.value
				? 'Type or paste text with JS escapes (e.g. Hello\\nWorld\\t\\u{1F30D})...'
				: 'Type or paste text here...'
		)),
		variant: InputVariant.Outlined,
		minLines: 4,
		maxLines: 12,
		autoResize: true,
		spellcheck: false,
		ariaLabel: 'Source input text',
	})

	const statsBar = new BrElement('div', {
		className: Styles.StatsStrip,
		attributes: { role: 'group', 'aria-label': 'Live text metrics' },
	}, [
		statButton(
			'Chars',
			State.computed(() => String(charStats.value.utf16Length)),
			ToolId.Chars
		),
		statButton(
			'Words',
			State.computed(() => String(wordStats.value.total)),
			ToolId.Words
		),
		statButton(
			'Lines',
			State.computed(() => String(lineStats.value.total)),
			ToolId.Line
		),
		statButton(
			'Width',
			State.computed(() => String(widthStats.value.maxLineWidth)),
			ToolId.Width
		),
		statButton(
			'UTF-16',
			State.computed<string>(() => (
				wellFormed.value.isWellFormed ? 'Valid' : 'Lone surrogate'
			)),
			ToolId.Wellformed,
			State.computed(() => !wellFormed.value.isWellFormed)
		),
	])

	return new BrCard({
		className: Styles.InputCard,
	}, [
		new BrElement('header', { className: Styles.PanelHeader }, [
			new BrElement('h2', { className: Styles.CardTitle }, ['Input']),
			actions,
		]),
		inputArea,
		createErrorBanner(state.escapeError),
		statsBar,
	])
}
