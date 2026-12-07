export type FindMatch = {
	start: number
	end: number
	value: string
}

export type FindOptions = {
	query: string
	caseSensitive?: boolean
	useRegex?: boolean
}

export type FindResult = {
	matches: FindMatch[]
	includes: boolean
	startsWith: boolean
	endsWith: boolean
	error?: string
}

export type FindIndexOptions = {
	query: string
	fromIndex?: number
	caseSensitive?: boolean
}

export type FindIndexResult = {
	indexOf: number
	lastIndexOf: number
	allIndices: FindMatch[]
}

export type LocaleCompareSensitivity = 'base' | 'accent' | 'case' | 'variant'
export type LocaleCompareCaseFirst = 'upper' | 'lower' | 'false'

export type LocaleCompareOptions = {
	locale?: string
	sensitivity?: LocaleCompareSensitivity
	numeric?: boolean
	ignorePunctuation?: boolean
	caseFirst?: LocaleCompareCaseFirst
}

export type LocaleCompareResult = {
	result: -1 | 0 | 1
	raw: number
	relation: '<' | '=' | '>'
	error?: string
}

/** Searches for literal or regex occurrences and computes includes/startsWith/endsWith. */
export function findInString(text: string, options: FindOptions): FindResult {
	const { query, caseSensitive = true, useRegex = false } = options
	if (query === '') {
		return {
			matches: [],
			includes: false,
			startsWith: false,
			endsWith: false,
		}
	}

	const flags = caseSensitive ? 'g' : 'gi'
	let regex: RegExp
	try {
		const pattern = useRegex
			? query
			: query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
		regex = new RegExp(pattern, flags)
	}
	catch (err) {
		return {
			matches: [],
			includes: false,
			startsWith: false,
			endsWith: false,
			error: err instanceof Error ? err.message : 'Invalid regular expression',
		}
	}

	const matches: FindMatch[] = []
	let exec = regex.exec(text)
	while (exec !== null) {
		const value = exec[0]
		matches.push({
			start: exec.index,
			end: exec.index + value.length,
			value,
		})
		if (value.length === 0) {
			regex.lastIndex++
		}
		if (matches.length >= 5000) {
			break
		}
		exec = regex.exec(text)
	}

	const includes = matches.length > 0
	const startsWith = matches.some(m => m.start === 0)
	const endsWith = matches.some(m => m.end === text.length)

	return { matches, includes, startsWith, endsWith }
}

/** Finds first, last, and all index positions of a substring starting from `fromIndex`. */
export function findIndexInString(text: string, options: FindIndexOptions): FindIndexResult {
	const { query, fromIndex = 0, caseSensitive = true } = options
	if (query === '') {
		return {
			indexOf: -1,
			lastIndexOf: -1,
			allIndices: [],
		}
	}

	const haystack = caseSensitive ? text : text.toLowerCase()
	const needle = caseSensitive ? query : query.toLowerCase()
	const safeFrom = Number.isFinite(fromIndex) ? Math.max(0, Math.floor(fromIndex)) : 0

	const firstIndex = haystack.indexOf(needle, safeFrom)
	const lastIndex = haystack.lastIndexOf(needle)

	const allIndices: FindMatch[] = []
	let cursor = safeFrom
	while (cursor <= haystack.length) {
		const found = haystack.indexOf(needle, cursor)
		if (found === -1) {
			break
		}
		allIndices.push({
			start: found,
			end: found + needle.length,
			value: text.slice(found, found + needle.length),
		})
		cursor = found + Math.max(1, needle.length)
		if (allIndices.length >= 5000) {
			break
		}
	}

	return {
		indexOf: firstIndex,
		lastIndexOf: lastIndex,
		allIndices,
	}
}

/** Compares two strings using `String.prototype.localeCompare` with collation options. */
export function compareLocaleStrings(
	a: string,
	b: string,
	options: LocaleCompareOptions = {}
): LocaleCompareResult {
	const locale = options.locale?.trim() || undefined
	const intlOptions: Intl.CollatorOptions = {
		sensitivity: options.sensitivity ?? 'variant',
		numeric: options.numeric ?? false,
		ignorePunctuation: options.ignorePunctuation ?? false,
		caseFirst: options.caseFirst ?? 'false',
	}

	try {
		const raw = a.localeCompare(b, locale, intlOptions)
		const result: -1 | 0 | 1 = raw < 0 ? -1 : raw > 0 ? 1 : 0
		const relation: '<' | '=' | '>' = result < 0 ? '<' : result > 0 ? '>' : '='
		return { result, raw, relation }
	}
	catch (err) {
		return {
			result: 0,
			raw: 0,
			relation: '=',
			error: err instanceof Error ? err.message : 'Invalid locale or collation options',
		}
	}
}
