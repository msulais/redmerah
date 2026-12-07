import { BrConfig, BrSnackBar, State } from '@biru/biru-ui'
import type { BrConfigAnimation, BrConfigTheme, BrSnackBarVariant } from '@biru/biru-ui'
import { escapeJsString, unescapeJsString } from '../core/escapes.js'
import type { CharCodeInlineFormat } from '../core/inspect.js'
import type { LocaleCompareCaseFirst, LocaleCompareSensitivity } from '../core/search.js'
import { ToolId } from '../shared/tools.js'

export type SplitFormat = 'lines' | 'json' | 'list'
export type Base64Mode = 'encode' | 'decode'
export type CharCodeMode = 'inspect' | 'decode'
export type CharCodeView = 'table' | CharCodeInlineFormat

const STORAGE_THEME_KEY = 'platform:theme'
const STORAGE_ANIMATION_KEY = 'platform:animation'
const MAX_HISTORY = 50

export const SAMPLE_TEXT =
	'Hello, Redmerah! This is a String Manipulation workbench.\n'
	+ 'Test camelCase, snake_case, UTF-8 世界 🌍, and numbers 123.'

function readStoredTheme(): BrConfigTheme {
	try {
		const raw = localStorage.getItem(STORAGE_THEME_KEY)
		if (raw === 'light') {
			return BrConfig.Theme.Light
		}
		if (raw === 'dark') {
			return BrConfig.Theme.Dark
		}
	}
	catch {
		// Ignore storage access failures in restricted contexts
	}
	return BrConfig.Theme.System
}

function readStoredAnimation(): BrConfigAnimation {
	try {
		const raw = localStorage.getItem(STORAGE_ANIMATION_KEY)
		if (raw === 'on') {
			return BrConfig.Animation.On
		}
		if (raw === 'off') {
			return BrConfig.Animation.Off
		}
	}
	catch {
		// Ignore storage access failures in restricted contexts
	}
	return BrConfig.Animation.System
}

/** Creates the centralized reactive state store for the String Manipulation app. */
export function createAppState(initialTool: ToolId = ToolId.Uppercase) {
	const theme = new State<BrConfigTheme>(readStoredTheme())
	const animation = new State<BrConfigAnimation>(readStoredAnimation())
	const rawInput = new State<string>('')
	const parseEscapes = new State<boolean>(false)
	const paramEscapes = new State<boolean>(false)
	const activeTool = new State<ToolId>(initialTool)
	const navQuery = new State<string>('')
	const drawerOpen = new State<boolean>(false)

	const params = {
		uppercaseLocale: new State(''),
		lowercaseLocale: new State(''),
		titlecaseSmartSmallWords: new State(false),
		replaceSearch: new State(''),
		replaceReplacement: new State(''),
		replaceAll: new State(true),
		replaceCaseSensitive: new State(true),
		replaceUseRegex: new State(false),
		splitDelimiter: new State(','),
		splitLimit: new State(''),
		splitUseRegex: new State(false),
		splitFormat: new State<SplitFormat>('list'),
		base64Mode: new State<Base64Mode>('encode'),
		base64UrlSafe: new State(false),
		repeatCount: new State('2'),
		repeatSeparator: new State(''),
		substringStart: new State('0'),
		substringEnd: new State(''),
		padstartLength: new State('10'),
		padstartPad: new State('0'),
		padstartPerLine: new State(false),
		padendLength: new State('10'),
		padendPad: new State('0'),
		padendPerLine: new State(false),
		findQuery: new State(''),
		findCaseSensitive: new State(true),
		findUseRegex: new State(false),
		findindexQuery: new State(''),
		findindexFrom: new State('0'),
		findindexCaseSensitive: new State(true),
		localeCompareText: new State(''),
		localeCompareLocale: new State(''),
		localeCompareSensitivity: new State<LocaleCompareSensitivity>('variant'),
		localeCompareCaseFirst: new State<LocaleCompareCaseFirst>('false'),
		localeCompareNumeric: new State(false),
		localeCompareIgnorePunctuation: new State(false),
		charcodeMode: new State<CharCodeMode>('inspect'),
		charcodeView: new State<CharCodeView>('table'),
		charcodeSeparator: new State(' '),
	}

	const parsedInput = State.computed(() => (
		parseEscapes.value
			? unescapeJsString(rawInput.value)
			: { output: rawInput.value }
	))
	const inputText = State.computed(() => parsedInput.value.output)
	const escapeError = State.computed(() => parsedInput.value.error)

	const undoStack = new State<string[]>([])
	const redoStack = new State<string[]>([])

	const canUndo = State.computed(() => undoStack.value.length > 0)
	const canRedo = State.computed(() => redoStack.value.length > 0)

	function resolveParam(value: string): string {
		return paramEscapes.value ? unescapeJsString(value).output : value
	}

	function setTheme(next: BrConfigTheme): void {
		theme.set(next)
		const stored = next === BrConfig.Theme.System ? 'auto' : next
		try {
			localStorage.setItem(STORAGE_THEME_KEY, stored)
		}
		catch {
			// Ignore storage errors
		}
		document.documentElement.setAttribute('data-theme', stored)
		document.documentElement.setAttribute('data-splash-theme', stored)
	}

	function setAnimation(next: BrConfigAnimation): void {
		animation.set(next)
		const stored = next === BrConfig.Animation.System ? 'auto' : next
		try {
			localStorage.setItem(STORAGE_ANIMATION_KEY, stored)
		}
		catch {
			// Ignore storage errors
		}
		document.documentElement.setAttribute('data-animation', stored)
		document.documentElement.setAttribute('data-splash-animation', stored)
	}

	function replaceInputWithHistory(next: string, options: { raw?: boolean } = {}): void {
		const targetRaw = !options.raw && parseEscapes.value ? escapeJsString(next) : next
		if (targetRaw === rawInput.value) {
			return
		}
		const prev = rawInput.value
		const nextUndo = [...undoStack.value, prev]
		if (nextUndo.length > MAX_HISTORY) {
			nextUndo.shift()
		}
		State.batch(() => {
			undoStack.set(nextUndo)
			redoStack.set([])
			rawInput.set(targetRaw)
		})
	}

	function undoInput(): void {
		if (undoStack.value.length === 0) {
			return
		}
		const nextUndo = [...undoStack.value]
		const previous = nextUndo.pop()!
		const nextRedo = [...redoStack.value, rawInput.value]
		State.batch(() => {
			undoStack.set(nextUndo)
			redoStack.set(nextRedo)
			rawInput.set(previous)
		})
	}

	function redoInput(): void {
		if (redoStack.value.length === 0) {
			return
		}
		const nextRedo = [...redoStack.value]
		const restored = nextRedo.pop()!
		const nextUndo = [...undoStack.value, rawInput.value]
		State.batch(() => {
			undoStack.set(nextUndo)
			redoStack.set(nextRedo)
			rawInput.set(restored)
		})
	}

	function showToast(
		message: string,
		variant: BrSnackBarVariant = BrSnackBar.Variant.Default
	): void {
		const bar = new BrSnackBar({
			variant,
			duration: 2400,
			position: BrSnackBar.Position.BottomRight,
		}, [message])
		void BrSnackBar.open(bar)
	}

	async function copyText(text: string, label = 'Copied to clipboard'): Promise<void> {
		try {
			await navigator.clipboard.writeText(text)
			showToast(label)
		}
		catch {
			showToast('Clipboard access failed', BrSnackBar.Variant.Error)
		}
	}

	return {
		theme,
		animation,
		rawInput,
		parseEscapes,
		paramEscapes,
		escapeError,
		inputText,
		activeTool,
		navQuery,
		drawerOpen,
		params,
		canUndo,
		canRedo,
		resolveParam,
		setTheme,
		setAnimation,
		replaceInputWithHistory,
		undoInput,
		redoInput,
		showToast,
		copyText,
	}
}

export type AppState = ReturnType<typeof createAppState>
