import {
	BrElement,
	BrFragment,
	BrInput,
	BrSwitch,
	InputVariant,
	State,
} from '@biru/biru-ui'
import {
	toCamelCase,
	toKebabCase,
	toLowerCase,
	toPascalCase,
	toSentenceCase,
	toSnakeCase,
	toTitleCase,
	toToggleCase,
	toUpperCase,
} from '../../core/case.js'
import * as Styles from '../../../_styles/styles.enum.js'
import type { AppState } from '../../state/app-state.js'
import { createField, createTextOutputSection } from './shared.js'

/** Panel for `uppercase` with optional locale. */
export function createUppercasePanel(state: AppState): BrFragment {
	const locale = state.params.uppercaseLocale
	const output = State.computed(() => toUpperCase(state.inputText.value, locale.value))

	return new BrFragment({}, [
		new BrElement('div', { className: Styles.OptionsRow }, [
			createField('Locale (optional, e.g. tr-TR)', new BrInput({
				value: locale,
				placeholder: 'Default',
				variant: InputVariant.Outlined,
			})),
		]),
		createTextOutputSection(state, output),
	])
}

/** Panel for `lowercase` with optional locale. */
export function createLowercasePanel(state: AppState): BrFragment {
	const locale = state.params.lowercaseLocale
	const output = State.computed(() => toLowerCase(state.inputText.value, locale.value))

	return new BrFragment({}, [
		new BrElement('div', { className: Styles.OptionsRow }, [
			createField('Locale (optional, e.g. tr-TR)', new BrInput({
				value: locale,
				placeholder: 'Default',
				variant: InputVariant.Outlined,
			})),
		]),
		createTextOutputSection(state, output),
	])
}

/** Panel for `togglecase`. */
export function createTogglecasePanel(state: AppState): BrFragment {
	const output = State.computed(() => toToggleCase(state.inputText.value))
	return new BrFragment({}, [createTextOutputSection(state, output)])
}

/** Panel for `sentencecase`. */
export function createSentencecasePanel(state: AppState): BrFragment {
	const output = State.computed(() => toSentenceCase(state.inputText.value))
	return new BrFragment({}, [createTextOutputSection(state, output)])
}

/** Panel for `titlecase` with optional small-words handling. */
export function createTitlecasePanel(state: AppState): BrFragment {
	const smartSmallWords = state.params.titlecaseSmartSmallWords
	const output = State.computed(() => (
		toTitleCase(state.inputText.value, smartSmallWords.value)
	))

	return new BrFragment({}, [
		new BrElement('div', { className: Styles.SwitchesRow }, [
			new BrSwitch({ checked: smartSmallWords }, [
				'Keep small words lowercase (of, the, and...)',
			]),
		]),
		createTextOutputSection(state, output),
	])
}

/** Panel for `snakecase`. */
export function createSnakecasePanel(state: AppState): BrFragment {
	const output = State.computed(() => toSnakeCase(state.inputText.value))
	return new BrFragment({}, [createTextOutputSection(state, output)])
}

/** Panel for `kebabcase`. */
export function createKebabcasePanel(state: AppState): BrFragment {
	const output = State.computed(() => toKebabCase(state.inputText.value))
	return new BrFragment({}, [createTextOutputSection(state, output)])
}

/** Panel for `pascalcase`. */
export function createPascalcasePanel(state: AppState): BrFragment {
	const output = State.computed(() => toPascalCase(state.inputText.value))
	return new BrFragment({}, [createTextOutputSection(state, output)])
}

/** Panel for `camelcase`. */
export function createCamelcasePanel(state: AppState): BrFragment {
	const output = State.computed(() => toCamelCase(state.inputText.value))
	return new BrFragment({}, [createTextOutputSection(state, output)])
}
