import {
	BrButton,
	BrElement,
	BrIcon,
	BrIf,
	BrMultiLineInput,
	Icons,
	InputVariant,
	State,
} from '@biru/biru-ui'
import type { ComponentChild, ReadableState } from '@biru/biru-ui'
import * as Styles from '../../../_styles/styles.enum.js'
import type { AppState } from '../../state/app-state.js'

/** Creates a labeled form field wrapper. */
export function createField(label: string, control: ComponentChild): BrElement<'label'> {
	return new BrElement('label', { className: Styles.Field }, [
		new BrElement('span', { className: Styles.FieldLabel }, [label]),
		control,
	])
}

/** Creates a reactive error banner shown only when `error` is a non-empty string. */
export function createErrorBanner(error: ReadableState<string | undefined>): BrIf {
	return new BrIf(
		State.computed(() => Boolean(error.value)),
		{},
		[
			new BrElement('div', {
				className: Styles.ErrorBanner,
				attributes: { role: 'alert' },
			}, [
				new BrIcon(Icons.Error),
				new BrElement('span', {}, [State.computed(() => error.value ?? '')]),
			]),
		]
	)
}

/** Creates a read-only output textarea with Copy and Apply-to-Input actions. */
export function createTextOutputSection(
	state: AppState,
	output: State<string>,
	options: {
		label?: string
		allowApply?: boolean
		extraBadge?: ReadableState<string>
	} = {}
): BrElement<'section'> {
	const { label = 'Output', allowApply = true, extraBadge } = options

	const buttons = [
		new BrButton({
			variant: [BrButton.Variant.Tonal],
			disabled: State.computed(() => output.value.length === 0),
			events: {
				click: async () => {
					await state.copyText(output.value)
				},
			},
		}, [new BrIcon(Icons.ContentCopy), 'Copy']),
		new BrButton({
			variant: [BrButton.Variant.Tonal],
			disabled: State.computed(() => output.value.length === 0),
			events: {
				click: async () => {
					await state.copyText(JSON.stringify(output.value), 'Copied as string literal')
				},
			},
		}, [new BrIcon(Icons.FormatQuote), 'Copy as String']),
	]

	if (allowApply) {
		buttons.push(new BrButton({
			variant: [BrButton.Variant.Filled],
			disabled: State.computed(() => output.value === state.inputText.value),
			events: {
				click: () => {
					state.replaceInputWithHistory(output.value)
					state.showToast('Applied output to input')
				},
			},
		}, [new BrIcon(Icons.ArrowForward), 'Apply to Input']))
	}

	const headerChildren: ComponentChild[] = [
		new BrElement('span', { className: Styles.SectionTitle }, [label]),
	]
	if (extraBadge) {
		headerChildren.push(
			new BrElement('span', { className: Styles.MetaBadge }, [extraBadge])
		)
	}

	return new BrElement('section', { className: Styles.OutputSection }, [
		new BrElement('div', { className: Styles.OutputHeader }, [
			new BrElement('div', { className: Styles.OutputTitleGroup }, headerChildren),
			new BrElement('div', { className: Styles.PanelActions }, buttons),
		]),
		new BrMultiLineInput({
			value: output,
			readOnly: true,
			variant: InputVariant.Tonal,
			minLines: 4,
			maxLines: 14,
			autoResize: true,
			spellcheck: false,
			ariaLabel: label,
		}),
	])
}

/** Creates a grid of metric tiles for inspect and search tools. */
export function createMetricGrid(
	items: readonly { label: string, value: ReadableState<string> | string }[]
): BrElement<'div'> {
	return new BrElement('div', { className: Styles.MetricGrid }, items.map(item => (
		new BrElement('div', { className: Styles.MetricTile }, [
			new BrElement('span', { className: Styles.MetricLabel }, [item.label]),
			new BrElement('strong', { className: Styles.MetricValue }, [item.value]),
		])
	)))
}
