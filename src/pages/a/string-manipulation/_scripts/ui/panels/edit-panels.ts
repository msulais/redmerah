import {
	BrButton,
	BrComboBox,
	BrComboBoxItem,
	BrElement,
	BrFor,
	BrFragment,
	BrIcon,
	BrIf,
	BrInput,
	BrSwitch,
	Icons,
	InputVariant,
	State,
} from '@biru/biru-ui'
import {
	decodeBase64,
	encodeBase64,
	extractSubstring,
	padEndString,
	padStartString,
	repeatString,
	replaceString,
	splitString,
} from '../../core/edit.js'
import * as Styles from '../../../_styles/styles.enum.js'
import type { AppState, Base64Mode, SplitFormat } from '../../state/app-state.js'
import { createErrorBanner, createField, createTextOutputSection } from './shared.js'

/** Panel for `replace` with literal/regex, replaceAll, and caseSensitive toggles. */
export function createReplacePanel(state: AppState): BrFragment {
	const search = state.params.replaceSearch
	const replacement = state.params.replaceReplacement
	const replaceAll = state.params.replaceAll
	const caseSensitive = state.params.replaceCaseSensitive
	const useRegex = state.params.replaceUseRegex

	const result = State.computed(() => replaceString(state.inputText.value, {
		search: useRegex.value ? search.value : state.resolveParam(search.value),
		replacement: state.resolveParam(replacement.value),
		replaceAll: replaceAll.value,
		caseSensitive: caseSensitive.value,
		useRegex: useRegex.value,
	}))

	return new BrFragment({}, [
		new BrElement('div', { className: Styles.OptionsRow }, [
			createField('Find', new BrInput({
				value: search,
				placeholder: 'Search text or pattern...',
				variant: InputVariant.Outlined,
			})),
			createField('Replace with', new BrInput({
				value: replacement,
				placeholder: 'Replacement text...',
				variant: InputVariant.Outlined,
			})),
		]),
		new BrElement('div', { className: Styles.SwitchesRow }, [
			new BrSwitch({ checked: replaceAll }, ['Replace all']),
			new BrSwitch({ checked: caseSensitive }, ['Case sensitive']),
			new BrSwitch({ checked: useRegex }, ['Use regex']),
		]),
		createErrorBanner(State.computed(() => result.value.error)),
		createTextOutputSection(
			state,
			State.computed(() => result.value.output),
			{
				extraBadge: State.computed(() => (
					`${result.value.count} ${result.value.count === 1 ? 'match' : 'matches'}`
				)),
			}
		),
	])
}

/** Panel for `split` with delimiter, regex toggle, optional limit, and output view format. */
export function createSplitPanel(state: AppState): BrFragment {
	const delimiter = state.params.splitDelimiter
	const limitText = state.params.splitLimit
	const useRegex = state.params.splitUseRegex
	const format = state.params.splitFormat

	const result = State.computed(() => {
		const rawLimit = limitText.value.trim()
		const limit = rawLimit === '' ? undefined : Number(rawLimit)
		return splitString(state.inputText.value, {
			delimiter: useRegex.value ? delimiter.value : state.resolveParam(delimiter.value),
			useRegex: useRegex.value,
			limit,
		})
	})

	const formattedText = State.computed(() => {
		const items = result.value.items
		if (format.value === 'json') {
			return JSON.stringify(items, null, 2)
		}
		return items.join('\n')
	})

	const indexedItems = State.computed(() => (
		result.value.items.map((item, idx) => ({ idx, item }))
	))

	return new BrFragment({}, [
		new BrElement('div', { className: Styles.OptionsRow }, [
			createField('Delimiter', new BrInput({
				value: delimiter,
				placeholder: 'e.g. , or \\s+',
				variant: InputVariant.Outlined,
			})),
			createField('Limit (optional)', new BrInput({
				value: limitText,
				type: BrInput.Type.Number,
				min: 0,
				placeholder: 'No limit',
				variant: InputVariant.Outlined,
			})),
			createField('View', new BrComboBox<SplitFormat>({
				value: format,
				variant: InputVariant.Outlined,
			}, [
				new BrComboBoxItem({ value: 'list' }, ['Indexed list']),
				new BrComboBoxItem({ value: 'lines' }, ['Newline text']),
				new BrComboBoxItem({ value: 'json' }, ['JSON array']),
			])),
		]),
		new BrElement('div', { className: Styles.SwitchesRow }, [
			new BrSwitch({ checked: useRegex }, ['Use regex']),
		]),
		createErrorBanner(State.computed(() => result.value.error)),
		new BrIf(
			State.computed(() => format.value === 'list'),
			{
				fallback: () => [
					createTextOutputSection(state, formattedText, {
						extraBadge: State.computed(() => `${result.value.items.length} parts`),
					}),
				],
			},
			[
				new BrElement('section', { className: Styles.OutputSection }, [
					new BrElement('div', { className: Styles.OutputHeader }, [
						new BrElement('div', { className: Styles.OutputTitleGroup }, [
							new BrElement('span', { className: Styles.SectionTitle }, ['Parts']),
							new BrElement('span', { className: Styles.MetaBadge }, [
								State.computed(() => `${result.value.items.length} items`),
							]),
						]),
						new BrElement('div', { className: Styles.PanelActions }, [
							new BrButton({
								variant: [BrButton.Variant.Tonal],
								events: {
									click: async () => {
										await state.copyText(JSON.stringify(result.value.items, null, 2))
									},
								},
							}, [new BrIcon(Icons.ContentCopy), 'Copy JSON']),
						]),
					]),
					new BrElement('ol', { className: Styles.IndexedList }, [
						new BrFor(indexedItems, { key: row => row.idx }, row => (
							new BrElement('li', {}, [
								new BrElement('span', { className: Styles.RowIndex }, [
									State.computed(() => String(row.value.idx)),
								]),
								new BrElement('code', {}, [
									State.computed(() => row.value.item === '' ? '(empty)' : row.value.item),
								]),
							])
						)),
					]),
				]),
			]
		),
	])
}

/** Panel for `base64` encode and decode with UTF-8 and URL-safe toggle. */
export function createBase64Panel(state: AppState): BrFragment {
	const mode = state.params.base64Mode
	const urlSafe = state.params.base64UrlSafe

	const result = State.computed(() => (
		mode.value === 'encode'
			? encodeBase64(state.inputText.value, urlSafe.value)
			: decodeBase64(state.inputText.value, urlSafe.value)
	))

	return new BrFragment({}, [
		new BrElement('div', { className: Styles.OptionsRow }, [
			createField('Mode', new BrComboBox<Base64Mode>({
				value: mode,
				variant: InputVariant.Outlined,
			}, [
				new BrComboBoxItem({ value: 'encode' }, ['Encode to Base64']),
				new BrComboBoxItem({ value: 'decode' }, ['Decode from Base64']),
			])),
		]),
		new BrElement('div', { className: Styles.SwitchesRow }, [
			new BrSwitch({ checked: urlSafe }, [
				'URL-safe (- and _, no padding)',
			]),
		]),
		createErrorBanner(State.computed(() => result.value.error)),
		createTextOutputSection(state, State.computed(() => result.value.output)),
	])
}

/** Panel for `repeat` with repetition count and optional separator. */
export function createRepeatPanel(state: AppState): BrFragment {
	const countText = state.params.repeatCount
	const separator = state.params.repeatSeparator

	const output = State.computed(() => {
		const count = Number(countText.value)
		return repeatString(state.inputText.value, count, state.resolveParam(separator.value))
	})

	return new BrFragment({}, [
		new BrElement('div', { className: Styles.OptionsRow }, [
			createField('Count', new BrInput({
				value: countText,
				type: BrInput.Type.Number,
				min: 0,
				max: 10000,
				variant: InputVariant.Outlined,
			})),
			createField('Separator (optional)', new BrInput({
				value: separator,
				placeholder: 'None',
				variant: InputVariant.Outlined,
			})),
		]),
		createTextOutputSection(state, output),
	])
}

/** Panel for `substring` with start/end indices and highlighted range preview. */
export function createSubstringPanel(state: AppState): BrFragment {
	const startText = state.params.substringStart
	const endText = state.params.substringEnd

	const result = State.computed(() => {
		const start = Number(startText.value)
		const end = endText.value.trim() === '' ? undefined : Number(endText.value)
		return extractSubstring(state.inputText.value, start, end)
	})

	const beforeSlice = State.computed(() => (
		state.inputText.value.slice(0, result.value.clampedStart)
	))
	const afterSlice = State.computed(() => (
		state.inputText.value.slice(result.value.clampedEnd)
	))

	return new BrFragment({}, [
		new BrElement('div', { className: Styles.OptionsRow }, [
			createField('Start index', new BrInput({
				value: startText,
				type: BrInput.Type.Number,
				min: 0,
				variant: InputVariant.Outlined,
			})),
			createField('End index (optional)', new BrInput({
				value: endText,
				type: BrInput.Type.Number,
				min: 0,
				placeholder: 'End of string',
				variant: InputVariant.Outlined,
			})),
		]),
		new BrIf(
			State.computed(() => state.inputText.value.length > 0),
			{},
			[
				new BrElement('div', { className: Styles.HighlightBox }, [
					new BrElement('span', { className: Styles.Dimmed }, [beforeSlice]),
					new BrElement('mark', {}, [State.computed(() => result.value.output)]),
					new BrElement('span', { className: Styles.Dimmed }, [afterSlice]),
				]),
			]
		),
		createTextOutputSection(state, State.computed(() => result.value.output), {
			extraBadge: State.computed(() => (
				`[${result.value.clampedStart}, ${result.value.clampedEnd})`
			)),
		}),
	])
}

function createPadPanel(state: AppState, mode: 'start' | 'end'): BrFragment {
	const targetLengthText = mode === 'start'
		? state.params.padstartLength
		: state.params.padendLength
	const padStr = mode === 'start'
		? state.params.padstartPad
		: state.params.padendPad
	const perLine = mode === 'start'
		? state.params.padstartPerLine
		: state.params.padendPerLine

	const output = State.computed(() => {
		const len = Number(targetLengthText.value)
		const pad = state.resolveParam(padStr.value)
		return mode === 'start'
			? padStartString(state.inputText.value, len, pad, perLine.value)
			: padEndString(state.inputText.value, len, pad, perLine.value)
	})

	return new BrFragment({}, [
		new BrElement('div', { className: Styles.OptionsRow }, [
			createField('Target length', new BrInput({
				value: targetLengthText,
				type: BrInput.Type.Number,
				min: 0,
				variant: InputVariant.Outlined,
			})),
			createField('Pad string', new BrInput({
				value: padStr,
				placeholder: 'Space',
				variant: InputVariant.Outlined,
			})),
		]),
		new BrElement('div', { className: Styles.SwitchesRow }, [
			new BrSwitch({ checked: perLine }, ['Apply per line']),
		]),
		createTextOutputSection(state, output),
	])
}

/** Panel for `padstart`. */
export function createPadstartPanel(state: AppState): BrFragment {
	return createPadPanel(state, 'start')
}

/** Panel for `padend`. */
export function createPadendPanel(state: AppState): BrFragment {
	return createPadPanel(state, 'end')
}
