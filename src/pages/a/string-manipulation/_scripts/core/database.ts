import type { State } from '@biru/biru-ui'
import { APP_STRING_MANIPULATION } from '@/constants/apps.js'
import { IDB } from '@/utils/indexeddb.js'
import { isToolId } from '../shared/tools.js'
import type {
	AppState,
	Base64Mode,
	CharCodeMode,
	CharCodeView,
	SplitFormat,
} from '../state/app-state.js'
import type { LocaleCompareCaseFirst, LocaleCompareSensitivity } from './search.js'

type StorageRecord<T = unknown> = {
	key: string
	value: T
}

const ObjectStoreNames = {
	Storage: 'storage',
} as const

const SPLIT_FORMATS = new Set<SplitFormat>(['lines', 'json', 'list'])
const BASE64_MODES = new Set<Base64Mode>(['encode', 'decode'])
const SENSITIVITIES = new Set<LocaleCompareSensitivity>(['base', 'accent', 'case', 'variant'])
const CASE_FIRSTS = new Set<LocaleCompareCaseFirst>(['upper', 'lower', 'false'])
const CHARCODE_MODES = new Set<CharCodeMode>(['inspect', 'decode'])
const CHARCODE_VIEWS = new Set<CharCodeView>(['table', 'utf16', 'codepoint', 'hex', 'binary'])

type Binding = {
	key: string
	state: State<any>
	validate: (value: unknown) => boolean
}

const isString = (v: unknown): boolean => typeof v === 'string'
const isBoolean = (v: unknown): boolean => typeof v === 'boolean'

function buildBindings(state: AppState): Binding[] {
	const { params } = state
	return [
		{ key: 'input-raw', state: state.rawInput, validate: isString },
		{ key: 'input-parse-escapes', state: state.parseEscapes, validate: isBoolean },
		{ key: 'param-escapes', state: state.paramEscapes, validate: isBoolean },
		{ key: 'active-tool', state: state.activeTool, validate: v => isString(v) && isToolId(v as string) },
		{ key: 'uppercase-locale', state: params.uppercaseLocale, validate: isString },
		{ key: 'lowercase-locale', state: params.lowercaseLocale, validate: isString },
		{ key: 'titlecase-smart', state: params.titlecaseSmartSmallWords, validate: isBoolean },
		{ key: 'replace-search', state: params.replaceSearch, validate: isString },
		{ key: 'replace-replacement', state: params.replaceReplacement, validate: isString },
		{ key: 'replace-all', state: params.replaceAll, validate: isBoolean },
		{ key: 'replace-case-sensitive', state: params.replaceCaseSensitive, validate: isBoolean },
		{ key: 'replace-use-regex', state: params.replaceUseRegex, validate: isBoolean },
		{ key: 'split-delimiter', state: params.splitDelimiter, validate: isString },
		{ key: 'split-limit', state: params.splitLimit, validate: isString },
		{ key: 'split-use-regex', state: params.splitUseRegex, validate: isBoolean },
		{
			key: 'split-format',
			state: params.splitFormat,
			validate: v => isString(v) && SPLIT_FORMATS.has(v as SplitFormat),
		},
		{
			key: 'base64-mode',
			state: params.base64Mode,
			validate: v => isString(v) && BASE64_MODES.has(v as Base64Mode),
		},
		{ key: 'base64-url-safe', state: params.base64UrlSafe, validate: isBoolean },
		{ key: 'repeat-count', state: params.repeatCount, validate: isString },
		{ key: 'repeat-separator', state: params.repeatSeparator, validate: isString },
		{ key: 'substring-start', state: params.substringStart, validate: isString },
		{ key: 'substring-end', state: params.substringEnd, validate: isString },
		{ key: 'padstart-length', state: params.padstartLength, validate: isString },
		{ key: 'padstart-pad', state: params.padstartPad, validate: isString },
		{ key: 'padstart-per-line', state: params.padstartPerLine, validate: isBoolean },
		{ key: 'padend-length', state: params.padendLength, validate: isString },
		{ key: 'padend-pad', state: params.padendPad, validate: isString },
		{ key: 'padend-per-line', state: params.padendPerLine, validate: isBoolean },
		{ key: 'find-query', state: params.findQuery, validate: isString },
		{ key: 'find-case-sensitive', state: params.findCaseSensitive, validate: isBoolean },
		{ key: 'find-use-regex', state: params.findUseRegex, validate: isBoolean },
		{ key: 'findindex-query', state: params.findindexQuery, validate: isString },
		{ key: 'findindex-from', state: params.findindexFrom, validate: isString },
		{ key: 'findindex-case-sensitive', state: params.findindexCaseSensitive, validate: isBoolean },
		{ key: 'locale-compare-text', state: params.localeCompareText, validate: isString },
		{ key: 'locale-compare-locale', state: params.localeCompareLocale, validate: isString },
		{
			key: 'locale-compare-sensitivity',
			state: params.localeCompareSensitivity,
			validate: v => isString(v) && SENSITIVITIES.has(v as LocaleCompareSensitivity),
		},
		{
			key: 'locale-compare-case-first',
			state: params.localeCompareCaseFirst,
			validate: v => isString(v) && CASE_FIRSTS.has(v as LocaleCompareCaseFirst),
		},
		{ key: 'locale-compare-numeric', state: params.localeCompareNumeric, validate: isBoolean },
		{
			key: 'locale-compare-ignore-punctuation',
			state: params.localeCompareIgnorePunctuation,
			validate: isBoolean,
		},
		{
			key: 'charcode-mode',
			state: params.charcodeMode,
			validate: v => isString(v) && CHARCODE_MODES.has(v as CharCodeMode),
		},
		{
			key: 'charcode-view',
			state: params.charcodeView,
			validate: v => isString(v) && CHARCODE_VIEWS.has(v as CharCodeView),
		},
		{ key: 'charcode-separator', state: params.charcodeSeparator, validate: isString },
	]
}

/**
 * Opens the app's IndexedDB store, restores persisted inputs/parameters into `state`,
 * and subscribes to future changes with debounced persistence.
 */
export function initDatabase(
	state: AppState,
	options: { hasUrlTool: boolean }
): void {
	if (typeof indexedDB === 'undefined') {
		return
	}

	const db = new IDB(APP_STRING_MANIPULATION.name.replace(/[^A-Za-z]/g, '_'))
	const bindings = buildBindings(state)
	const bindingMap = new Map(bindings.map(b => [b.key, b]))
	const timeouts = new Map<string, ReturnType<typeof setTimeout>>()
	let isHydrating = false

	function saveItem(key: string, value: unknown, delayMs = 250): void {
		clearTimeout(timeouts.get(key))
		timeouts.set(key, setTimeout(() => {
			db
				.writeStore(ObjectStoreNames.Storage)
				?.put({ key, value } satisfies StorageRecord)
		}, delayMs))
	}

	for (const binding of bindings) {
		binding.state.subscribe(value => {
			if (isHydrating) {
				return
			}
			saveItem(binding.key, value)
		})
	}

	void db.open({
		onSuccess() {
			const store = db.readStore(ObjectStoreNames.Storage)
			if (!store) {
				return
			}
			void db.cursor(store, cursor => {
				if (!cursor) {
					return false
				}
				const key = String(cursor.key)
				const value = (cursor.value as StorageRecord | undefined)?.value
				if (value === null || value === undefined) {
					return true
				}
				if (key === 'active-tool' && options.hasUrlTool) {
					return true
				}
				const binding = bindingMap.get(key)
				if (binding && binding.validate(value)) {
					isHydrating = true
					try {
						binding.state.set(value)
					}
					finally {
						isHydrating = false
					}
				}
				return true
			})
		},
		onUpgrade(_, upgradeDb) {
			upgradeDb.createStore<StorageRecord>({
				name: ObjectStoreNames.Storage,
				keyPath: 'key',
				indexs: ['key', 'value'],
			})
		},
	}).catch(() => {
		// Ignore IndexedDB failures in restricted/private contexts
	})
}
