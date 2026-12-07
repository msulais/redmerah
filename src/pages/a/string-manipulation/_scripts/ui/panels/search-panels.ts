import {
	BrComboBox,
	BrComboBoxItem,
	BrElement,
	BrFor,
	BrFragment,
	BrIf,
	BrInput,
	BrMultiLineInput,
	BrSwitch,
	InputVariant,
	State,
} from '@biru/biru-ui'
import {
	compareLocaleStrings,
	findInString,
	findIndexInString,
} from '../../core/search.js'
import type {
	FindMatch,
	LocaleCompareCaseFirst,
	LocaleCompareSensitivity,
} from '../../core/search.js'
import * as Styles from '../../../_styles/styles.enum.js'
import type { AppState } from '../../state/app-state.js'
import { createErrorBanner, createField, createMetricGrid } from './shared.js'

type HighlightSegment = {
	id: string
	text: string
	isMatch: boolean
}

function buildHighlightSegments(text: string, matches: readonly FindMatch[]): HighlightSegment[] {
	if (matches.length === 0) {
		return [{ id: '0-raw', text, isMatch: false }]
	}

	const segments: HighlightSegment[] = []
	let cursor = 0
	for (let i = 0; i < matches.length; i++) {
		const m = matches[i]!
		if (m.start > cursor) {
			segments.push({
				id: `${i}-pre`,
				text: text.slice(cursor, m.start),
				isMatch: false,
			})
		}
		if (m.end > m.start) {
			segments.push({
				id: `${i}-hit`,
				text: text.slice(m.start, m.end),
				isMatch: true,
			})
		}
		cursor = Math.max(cursor, m.end)
	}
	if (cursor < text.length) {
		segments.push({
			id: 'tail',
			text: text.slice(cursor),
			isMatch: false,
		})
	}
	return segments
}

/** Panel for `find` showing match highlights and includes/startsWith/endsWith flags. */
export function createFindPanel(state: AppState): BrFragment {
	const query = state.params.findQuery
	const caseSensitive = state.params.findCaseSensitive
	const useRegex = state.params.findUseRegex

	const result = State.computed(() => findInString(state.inputText.value, {
		query: useRegex.value ? query.value : state.resolveParam(query.value),
		caseSensitive: caseSensitive.value,
		useRegex: useRegex.value,
	}))

	const segments = State.computed(() => (
		buildHighlightSegments(state.inputText.value, result.value.matches)
	))

	return new BrFragment({}, [
		new BrElement('div', { className: Styles.OptionsRow }, [
			createField('Search query', new BrInput({
				value: query,
				placeholder: 'Type text or regex to find...',
				variant: InputVariant.Outlined,
			})),
		]),
		new BrElement('div', { className: Styles.SwitchesRow }, [
			new BrSwitch({ checked: caseSensitive }, ['Case sensitive']),
			new BrSwitch({ checked: useRegex }, ['Use regex']),
		]),
		createErrorBanner(State.computed(() => result.value.error)),
		createMetricGrid([
			{ label: 'Matches', value: State.computed(() => String(result.value.matches.length)) },
			{ label: 'includes()', value: State.computed(() => (result.value.includes ? 'true' : 'false')) },
			{ label: 'startsWith()', value: State.computed(() => (result.value.startsWith ? 'true' : 'false')) },
			{ label: 'endsWith()', value: State.computed(() => (result.value.endsWith ? 'true' : 'false')) },
		]),
		new BrIf(
			State.computed(() => state.inputText.value.length > 0),
			{},
			[
				new BrElement('div', { className: Styles.HighlightBox }, [
					new BrFor(segments, { key: s => s.id }, seg => new BrIf(
						State.computed(() => seg.value.isMatch),
						{
							fallback: () => [
								new BrElement('span', {}, [State.computed(() => seg.value.text)]),
							],
						},
						[
							new BrElement('mark', {}, [State.computed(() => seg.value.text)]),
						]
					)),
				]),
			]
		),
	])
}

/** Panel for `findindex` showing indexOf, lastIndexOf, and all match offsets. */
export function createFindindexPanel(state: AppState): BrFragment {
	const query = state.params.findindexQuery
	const fromIndexText = state.params.findindexFrom
	const caseSensitive = state.params.findindexCaseSensitive

	const result = State.computed(() => findIndexInString(state.inputText.value, {
		query: state.resolveParam(query.value),
		fromIndex: Number(fromIndexText.value),
		caseSensitive: caseSensitive.value,
	}))

	const indexedMatches = State.computed(() => (
		result.value.allIndices.map((m, i) => ({ idx: i, ...m }))
	))

	return new BrFragment({}, [
		new BrElement('div', { className: Styles.OptionsRow }, [
			createField('Substring', new BrInput({
				value: query,
				placeholder: 'Search substring...',
				variant: InputVariant.Outlined,
			})),
			createField('From index', new BrInput({
				value: fromIndexText,
				type: BrInput.Type.Number,
				min: 0,
				variant: InputVariant.Outlined,
			})),
		]),
		new BrElement('div', { className: Styles.SwitchesRow }, [
			new BrSwitch({ checked: caseSensitive }, ['Case sensitive']),
		]),
		createMetricGrid([
			{ label: 'indexOf()', value: State.computed(() => String(result.value.indexOf)) },
			{ label: 'lastIndexOf()', value: State.computed(() => String(result.value.lastIndexOf)) },
			{
				label: 'Occurrences',
				value: State.computed(() => String(result.value.allIndices.length)),
			},
		]),
		new BrIf(
			State.computed(() => indexedMatches.value.length > 0),
			{},
			[
				new BrElement('ol', { className: Styles.IndexedList }, [
					new BrFor(indexedMatches, { key: row => row.idx }, row => (
						new BrElement('li', {}, [
							new BrElement('span', { className: Styles.RowIndex }, [
								State.computed(() => `[${row.value.start}..${row.value.end})`),
							]),
							new BrElement('code', {}, [State.computed(() => row.value.value)]),
						])
					)),
				]),
			]
		),
	])
}

/** Panel for `localeCompare` comparing input text (A) against a second string (B). */
export function createLocaleComparePanel(state: AppState): BrFragment {
	const compareText = state.params.localeCompareText
	const locale = state.params.localeCompareLocale
	const sensitivity = state.params.localeCompareSensitivity
	const caseFirst = state.params.localeCompareCaseFirst
	const numeric = state.params.localeCompareNumeric
	const ignorePunctuation = state.params.localeCompareIgnorePunctuation

	const result = State.computed(() => compareLocaleStrings(
		state.inputText.value,
		state.resolveParam(compareText.value),
		{
			locale: locale.value,
			sensitivity: sensitivity.value,
			caseFirst: caseFirst.value,
			numeric: numeric.value,
			ignorePunctuation: ignorePunctuation.value,
		}
	))

	const summary = State.computed(() => {
		if (result.value.result < 0) {
			return 'Input A comes before B'
		}
		if (result.value.result > 0) {
			return 'Input A comes after B'
		}
		return 'Input A and B are equivalent'
	})

	return new BrFragment({}, [
		createField('Compare against (String B)', new BrMultiLineInput({
			value: compareText,
			placeholder: 'Type second string to compare...',
			variant: InputVariant.Outlined,
			minLines: 2,
			maxLines: 6,
			autoResize: true,
			spellcheck: false,
		})),
		new BrElement('div', { className: Styles.OptionsRow }, [
			createField('Locale (optional)', new BrInput({
				value: locale,
				placeholder: 'e.g. en-US, de-DE, sv',
				variant: InputVariant.Outlined,
			})),
			createField('Sensitivity', new BrComboBox<LocaleCompareSensitivity>({
				value: sensitivity,
				variant: InputVariant.Outlined,
			}, [
				new BrComboBoxItem({ value: 'variant' }, ['variant (all differences)']),
				new BrComboBoxItem({ value: 'base' }, ['base (ignore case & accents)']),
				new BrComboBoxItem({ value: 'accent' }, ['accent (ignore case)']),
				new BrComboBoxItem({ value: 'case' }, ['case (ignore accents)']),
			])),
			createField('Case first', new BrComboBox<LocaleCompareCaseFirst>({
				value: caseFirst,
				variant: InputVariant.Outlined,
			}, [
				new BrComboBoxItem({ value: 'false' }, ['Locale default']),
				new BrComboBoxItem({ value: 'upper' }, ['Upper first']),
				new BrComboBoxItem({ value: 'lower' }, ['Lower first']),
			])),
		]),
		new BrElement('div', { className: Styles.SwitchesRow }, [
			new BrSwitch({ checked: numeric }, ['Numeric (file2 < file10)']),
			new BrSwitch({ checked: ignorePunctuation }, [
				'Ignore punctuation',
			]),
		]),
		createErrorBanner(State.computed(() => result.value.error)),
		createMetricGrid([
			{ label: 'Result', value: State.computed(() => String(result.value.result)) },
			{ label: 'Order', value: State.computed(() => `A ${result.value.relation} B`) },
			{ label: 'Summary', value: summary },
		]),
	])
}
