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
	Icons,
	InputVariant,
	State,
} from '@biru/biru-ui'
import {
	analyzeChars,
	analyzeLines,
	analyzeWords,
	checkWellFormed,
	decodeCharCodes,
	formatCharCodesInline,
	inspectCharCodes,
	measureStringWidth,
} from '../../core/inspect.js'
import * as Styles from '../../../_styles/styles.enum.js'
import type { AppState, CharCodeMode, CharCodeView } from '../../state/app-state.js'
import {
	createErrorBanner,
	createField,
	createMetricGrid,
	createTextOutputSection,
} from './shared.js'

function formatDisplayChar(char: string): string {
	if (char === ' ') {
		return '␠ (space)'
	}
	if (char === '\n') {
		return '↵ (LF)'
	}
	if (char === '\r') {
		return '␍ (CR)'
	}
	if (char === '\t') {
		return '⇥ (TAB)'
	}
	return char
}

/** Panel for `words` showing word counts and top word frequencies. */
export function createWordsPanel(state: AppState): BrFragment {
	const stats = State.computed(() => analyzeWords(state.inputText.value))
	const topWords = State.computed(() => stats.value.frequencies.slice(0, 100))

	return new BrFragment({}, [
		createMetricGrid([
			{ label: 'Total words', value: State.computed(() => String(stats.value.total)) },
			{ label: 'Unique words', value: State.computed(() => String(stats.value.unique)) },
			{ label: 'Avg length', value: State.computed(() => String(stats.value.avgLength)) },
		]),
		new BrIf(
			State.computed(() => topWords.value.length > 0),
			{
				fallback: () => [
					new BrElement('p', { className: Styles.EmptyHint }, ['Enter text to see word frequencies.']),
				],
			},
			[
				new BrElement('div', { className: Styles.TableWrap }, [
					new BrElement('table', { className: Styles.DataTable }, [
						new BrElement('thead', {}, [
							new BrElement('tr', {}, [
								new BrElement('th', {}, ['Word']),
								new BrElement('th', {}, ['Count']),
							]),
						]),
						new BrElement('tbody', {}, [
							new BrFor(topWords, { key: item => item.word }, item => (
								new BrElement('tr', {}, [
									new BrElement('td', {}, [
										new BrElement('code', {}, [State.computed(() => item.value.word)]),
									]),
									new BrElement('td', {}, [State.computed(() => String(item.value.count))]),
								])
							)),
						]),
					]),
				]),
			]
		),
	])
}

/** Panel for `chars` showing UTF-16, code points, graphemes, non-whitespace, and UTF-8 bytes. */
export function createCharsPanel(state: AppState): BrFragment {
	const stats = State.computed(() => analyzeChars(state.inputText.value))

	return new BrFragment({}, [
		createMetricGrid([
			{ label: 'UTF-16 (.length)', value: State.computed(() => String(stats.value.utf16Length)) },
			{ label: 'Code points', value: State.computed(() => String(stats.value.codePoints)) },
			{ label: 'Graphemes', value: State.computed(() => String(stats.value.graphemes)) },
			{
				label: 'Without whitespace',
				value: State.computed(() => String(stats.value.withoutWhitespace)),
			},
			{ label: 'UTF-8 bytes', value: State.computed(() => String(stats.value.utf8Bytes)) },
		]),
	])
}

/** Panel for `line` showing line counts, lengths, and detected line-ending type. */
export function createLinePanel(state: AppState): BrFragment {
	const stats = State.computed(() => analyzeLines(state.inputText.value))

	return new BrFragment({}, [
		createMetricGrid([
			{ label: 'Total lines', value: State.computed(() => String(stats.value.total)) },
			{ label: 'Non-empty', value: State.computed(() => String(stats.value.nonEmpty)) },
			{ label: 'Empty', value: State.computed(() => String(stats.value.empty)) },
			{ label: 'Longest line', value: State.computed(() => String(stats.value.longest)) },
			{ label: 'Shortest line', value: State.computed(() => String(stats.value.shortest)) },
			{ label: 'Line ending', value: State.computed(() => stats.value.lineEnding) },
		]),
	])
}

/** Panel for `width` showing terminal / East Asian visual column widths. */
export function createWidthPanel(state: AppState): BrFragment {
	const stats = State.computed(() => measureStringWidth(state.inputText.value))
	const perLine = State.computed(() => (
		stats.value.lineWidths.map((w, idx) => ({ line: idx + 1, width: w }))
	))

	return new BrFragment({}, [
		createMetricGrid([
			{ label: 'Max line width', value: State.computed(() => `${stats.value.maxLineWidth} cols`) },
			{ label: 'Total width', value: State.computed(() => `${stats.value.totalWidth} cols`) },
			{ label: 'Lines measured', value: State.computed(() => String(stats.value.lineWidths.length)) },
		]),
		new BrIf(
			State.computed(() => perLine.value.length > 0),
			{
				fallback: () => [
					new BrElement('p', { className: Styles.EmptyHint }, [
						'ASCII = 1 col, CJK & emoji = 2 cols, combining marks = 0 cols.',
					]),
				],
			},
			[
				new BrElement('ol', { className: Styles.IndexedList }, [
					new BrFor(perLine, { key: row => row.line }, row => (
						new BrElement('li', {}, [
							new BrElement('span', { className: Styles.RowIndex }, [
								State.computed(() => `Line ${row.value.line}`),
							]),
							new BrElement('code', {}, [
								State.computed(() => `${row.value.width} cols`),
							]),
						])
					)),
				]),
			]
		),
	])
}

/** Panel for `charcode` supporting table/inline code inspection and decoding back to text. */
export function createCharcodePanel(state: AppState): BrFragment {
	const mode = state.params.charcodeMode
	const view = state.params.charcodeView
	const separator = state.params.charcodeSeparator
	const entries = State.computed(() => inspectCharCodes(state.inputText.value, 500))
	const decoded = State.computed(() => decodeCharCodes(state.inputText.value))
	const inlineOutput = State.computed(() => {
		if (view.value === 'table') {
			return ''
		}
		return formatCharCodesInline(
			state.inputText.value,
			view.value,
			state.resolveParam(separator.value)
		)
	})

	return new BrFragment({}, [
		new BrElement('div', { className: Styles.OptionsRow }, [
			createField('Mode', new BrComboBox<CharCodeMode>({
				value: mode,
				variant: InputVariant.Outlined,
			}, [
				new BrComboBoxItem({ value: 'inspect' }, ['Inspect char codes']),
				new BrComboBoxItem({ value: 'decode' }, ['Decode codes to text (65, U+0042, 0x43)']),
			])),
			new BrIf(
				State.computed(() => mode.value === 'inspect'),
				{},
				[
					createField('View', new BrComboBox<CharCodeView>({
						value: view,
						variant: InputVariant.Outlined,
					}, [
						new BrComboBoxItem({ value: 'table' }, ['Table (all columns)']),
						new BrComboBoxItem({ value: 'utf16' }, ['Inline UTF-16']),
						new BrComboBoxItem({ value: 'codepoint' }, ['Inline Code Point']),
						new BrComboBoxItem({ value: 'hex' }, ['Inline Hex (U+XXXX)']),
						new BrComboBoxItem({ value: 'binary' }, ['Inline Binary']),
					])),
				]
			),
			new BrIf(
				State.computed(() => mode.value === 'inspect' && view.value !== 'table'),
				{},
				[
					createField('Separator', new BrInput({
						value: separator,
						placeholder: 'Space',
						variant: InputVariant.Outlined,
					})),
				]
			),
		]),
		new BrIf(
			State.computed(() => mode.value === 'inspect'),
			{
				fallback: () => [
					createErrorBanner(State.computed(() => decoded.value.error)),
					createTextOutputSection(state, State.computed(() => decoded.value.output), {
						label: 'Decoded text',
					}),
				],
			},
			[
				new BrIf(
					State.computed(() => view.value === 'table'),
					{
						fallback: () => [
							createTextOutputSection(state, inlineOutput, {
								label: 'Inline output',
							}),
						],
					},
					[
						new BrIf(
							State.computed(() => entries.value.length > 0),
							{
								fallback: () => [
									new BrElement('p', { className: Styles.EmptyHint }, [
										'Enter text to inspect UTF-16 and Unicode code points.',
									]),
								],
							},
							[
								new BrElement('div', { className: Styles.TableWrap }, [
									new BrElement('table', { className: Styles.DataTable }, [
										new BrElement('thead', {}, [
											new BrElement('tr', {}, [
												new BrElement('th', {}, ['#']),
												new BrElement('th', {}, ['Char']),
												new BrElement('th', {}, ['UTF-16']),
												new BrElement('th', {}, ['Code Point']),
												new BrElement('th', {}, ['Hex']),
												new BrElement('th', {}, ['Binary']),
											]),
										]),
										new BrElement('tbody', {}, [
											new BrFor(entries, { key: e => e.index }, e => (
												new BrElement('tr', {}, [
													new BrElement('td', {}, [
														State.computed(() => String(e.value.index)),
													]),
													new BrElement('td', {}, [
														new BrElement('code', {}, [
															State.computed(() => formatDisplayChar(e.value.char)),
														]),
													]),
													new BrElement('td', {}, [
														State.computed(() => String(e.value.utf16)),
													]),
													new BrElement('td', {}, [
														State.computed(() => String(e.value.codePoint)),
													]),
													new BrElement('td', {}, [
														new BrElement('code', {}, [
															State.computed(() => e.value.hex),
														]),
													]),
													new BrElement('td', {}, [
														new BrElement('code', {}, [
															State.computed(() => e.value.binary),
														]),
													]),
												])
											)),
										]),
									]),
								]),
							]
						),
					]
				),
			]
		),
	])
}

/** Panel for `wellformed` checking `isWellFormed()` and repairing via `toWellFormed()`. */
export function createWellformedPanel(state: AppState): BrFragment {
	const result = State.computed(() => checkWellFormed(state.inputText.value))

	return new BrFragment({}, [
		new BrElement('div', { className: Styles.PanelActions }, [
			new BrButton({
				variant: [BrButton.Variant.Tonal],
				events: {
					click: () => {
						if (state.parseEscapes.value) {
							state.replaceInputWithHistory(state.rawInput.value + '\\uD800', { raw: true })
						}
						else {
							state.replaceInputWithHistory(state.inputText.value + '\uD800', { raw: true })
						}
						state.showToast('Inserted lone high surrogate (0xD800)')
					},
				},
			}, [new BrIcon(Icons.Warning), 'Insert lone surrogate']),
		]),
		createMetricGrid([
			{
				label: 'isWellFormed()',
				value: State.computed(() => (result.value.isWellFormed ? 'true' : 'false')),
			},
			{
				label: 'Lone surrogates',
				value: State.computed(() => String(result.value.loneSurrogates.length)),
			},
		]),
		new BrIf(
			State.computed(() => result.value.loneSurrogates.length > 0),
			{},
			[
				new BrElement('ol', { className: Styles.IndexedList }, [
					new BrFor(
						State.computed(() => result.value.loneSurrogates),
						{ key: item => item.index },
						item => new BrElement('li', {}, [
							new BrElement('span', { className: Styles.RowIndex }, [
								State.computed(() => `Index ${item.value.index}`),
							]),
							new BrElement('code', {}, [
								State.computed(() => `${item.value.hex} (lone ${item.value.kind} surrogate)`),
							]),
						])
					),
				]),
			]
		),
		createTextOutputSection(state, State.computed(() => result.value.fixed), {
			label: 'toWellFormed() output',
		}),
	])
}
