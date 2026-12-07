import {
	BrButton,
	BrDrawer,
	BrElement,
	BrFor,
	BrIcon,
	BrIf,
	BrInput,
	BrTooltip,
	Icons,
	InputVariant,
	State,
} from '@biru/biru-ui'
import * as Styles from '../../_styles/styles.enum.js'
import type { ToolDefinition, ToolId } from '../shared/tools.js'
import { TOOL_CATEGORIES, TOOLS } from '../shared/tools.js'
import type { AppState } from '../state/app-state.js'

type ButtonVariant = (typeof BrButton.Variant)[keyof typeof BrButton.Variant]

type ToolGroup = {
	id: string
	label: string
	tools: ToolDefinition[]
}

function matchesQuery(tool: ToolDefinition, query: string): boolean {
	if (query === '') {
		return true
	}
	const q = query.toLowerCase()
	if (tool.label.toLowerCase().includes(q) || tool.id.toLowerCase().includes(q)) {
		return true
	}
	if (tool.description.toLowerCase().includes(q)) {
		return true
	}
	return tool.keywords.some(k => k.toLowerCase().includes(q))
}

/** Creates the searchable, categorized tool navigation list. */
export function createNavigationContent(
	state: AppState,
	onSelectTool: (id: ToolId) => void
): BrElement<'nav'> {
	const groups = State.computed<ToolGroup[]>(() => {
		const q = state.navQuery.value.trim()
		const result: ToolGroup[] = []
		for (const cat of TOOL_CATEGORIES) {
			const matched = TOOLS.filter(t => t.category === cat.id && matchesQuery(t, q))
			if (matched.length > 0) {
				result.push({ id: cat.id, label: cat.label, tools: matched })
			}
		}
		return result
	})

	const searchInput = new BrInput({
		value: state.navQuery,
		placeholder: 'Filter 25 tools...',
		variant: InputVariant.Outlined,
		ariaLabel: 'Filter tools',
		leading: new BrIcon(Icons.Search),
		trailing: new BrIf(
			State.computed(() => state.navQuery.value.length > 0),
			{},
			[
				new BrTooltip({ content: 'Clear filter' }, [
					new BrButton({
						size: BrButton.Size.Small,
						variant: [BrButton.Variant.Icon],
						attributes: { 'aria-label': 'Clear filter' },
						events: {
							click: () => {
								state.navQuery.set('')
							},
						},
					}, [new BrIcon(Icons.Close)]),
				]),
			]
		),
	})

	return new BrElement('nav', {
		className: Styles.ToolNav,
		attributes: { 'aria-label': 'String tools' },
	}, [
		new BrElement('div', { className: Styles.ToolNavSearch }, [searchInput]),
		new BrElement('div', { className: Styles.ToolNavList }, [
			new BrIf(
				State.computed(() => groups.value.length > 0),
				{
					fallback: () => [
						new BrElement('p', { className: Styles.EmptyHint }, ['No matching tools.']),
					],
				},
				[
					new BrFor(groups, { key: g => g.id }, group => new BrElement('section', {}, [
						new BrElement('h3', {}, [State.computed(() => group.value.label)]),
						new BrElement('ul', {}, [
							new BrFor(
								State.computed(() => group.value.tools),
								{ key: t => t.id },
								tool => new BrElement('li', {}, [
									new BrButton({
										variant: State.computed<ButtonVariant[]>(() => (
											state.activeTool.value === tool.value.id
												? [BrButton.Variant.Tonal, BrButton.Variant.Colored]
												: []
										)),
										attributes: {
											'aria-current': State.computed(() => (
												state.activeTool.value === tool.value.id
													? 'page'
													: undefined
											)),
										},
										events: {
											click: () => {
												onSelectTool(tool.value.id)
											},
										},
									}, [State.computed(() => tool.value.label)]),
								])
							),
						]),
					])),
				]
			),
		]),
	])
}

/** Creates the mobile slide-over navigation drawer wrapping the tool list. */
export function createMobileDrawer(
	state: AppState,
	onSelectTool: (id: ToolId) => void
): BrDrawer {
	return new BrDrawer({
		open: state.drawerOpen,
		side: BrDrawer.Side.Left,
		dismissible: true,
		ariaLabel: 'String tools navigation',
		header: [
			new BrElement('h2', { className: Styles.CardTitle }, ['Tools']),
			new BrTooltip({ content: 'Close navigation' }, [
				new BrButton({
					variant: [BrButton.Variant.Icon],
					attributes: { 'aria-label': 'Close navigation' },
					events: {
						click: () => {
							state.drawerOpen.set(false)
						},
					},
				}, [new BrIcon(Icons.Close)]),
			]),
		],
	}, [
		createNavigationContent(state, id => {
			onSelectTool(id)
			state.drawerOpen.set(false)
		}),
	])
}
