export type SplitOptions = {
	delimiter: string
	useRegex?: boolean
	limit?: number
}

export type SplitResult = {
	items: string[]
	error?: string
}

export type ReplaceOptions = {
	search: string
	replacement: string
	replaceAll?: boolean
	caseSensitive?: boolean
	useRegex?: boolean
}

export type ReplaceResult = {
	output: string
	count: number
	error?: string
}

export type Base64Result = {
	output: string
	error?: string
}

export type SubstringResult = {
	output: string
	clampedStart: number
	clampedEnd: number
}

/** Splits text using a literal delimiter or regular expression with optional limit. */
export function splitString(text: string, options: SplitOptions): SplitResult {
	const limit = options.limit !== undefined && Number.isFinite(options.limit) && options.limit >= 0
		? Math.floor(options.limit)
		: undefined

	if (options.useRegex) {
		try {
			const regex = new RegExp(options.delimiter)
			return { items: text.split(regex, limit) }
		}
		catch (err) {
			return {
				items: [],
				error: err instanceof Error ? err.message : 'Invalid regular expression',
			}
		}
	}

	return { items: text.split(options.delimiter, limit) }
}

/** Replaces literal or regex matches in text and reports the match count. */
export function replaceString(text: string, options: ReplaceOptions): ReplaceResult {
	const {
		search,
		replacement,
		replaceAll = true,
		caseSensitive = true,
		useRegex = false,
	} = options

	if (search === '') {
		return { output: text, count: 0 }
	}

	const flags = `${replaceAll ? 'g' : ''}${caseSensitive ? '' : 'i'}`

	if (useRegex) {
		try {
			const regex = new RegExp(search, flags)
			let count = 0
			const output = text.replace(regex, (...args) => {
				count++
				// Delegate to native replacement syntax ($1, $&, etc.) on the matched slice
				const match = args[0] as string
				const single = new RegExp(search, caseSensitive ? '' : 'i')
				return match.replace(single, replacement)
			})
			return { output, count }
		}
		catch (err) {
			return {
				output: text,
				count: 0,
				error: err instanceof Error ? err.message : 'Invalid regular expression',
			}
		}
	}

	const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
	const regex = new RegExp(escaped, flags)
	let count = 0
	const output = text.replace(regex, () => {
		count++
		return replacement
	})
	return { output, count }
}

/** Encodes a UTF-8 string to standard or URL-safe Base64. */
export function encodeBase64(text: string, urlSafe = false): Base64Result {
	try {
		const bytes = new TextEncoder().encode(text)
		let binary = ''
		for (let i = 0; i < bytes.length; i++) {
			binary += String.fromCharCode(bytes[i]!)
		}
		let encoded = btoa(binary)
		if (urlSafe) {
			encoded = encoded.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
		}
		return { output: encoded }
	}
	catch (err) {
		return {
			output: '',
			error: err instanceof Error ? err.message : 'Failed to encode Base64',
		}
	}
}

/** Decodes a standard or URL-safe Base64 string back to UTF-8 text. */
export function decodeBase64(text: string, urlSafe = false): Base64Result {
	try {
		let normalized = text.trim()
		if (normalized === '') {
			return { output: '' }
		}
		if (urlSafe) {
			normalized = normalized.replace(/-/g, '+').replace(/_/g, '/')
			const remainder = normalized.length % 4
			if (remainder > 0) {
				normalized += '='.repeat(4 - remainder)
			}
		}
		const binary = atob(normalized)
		const bytes = new Uint8Array(binary.length)
		for (let i = 0; i < binary.length; i++) {
			bytes[i] = binary.charCodeAt(i)
		}
		return { output: new TextDecoder().decode(bytes) }
	}
	catch (err) {
		return {
			output: '',
			error: err instanceof Error ? err.message : 'Invalid Base64 input',
		}
	}
}

/** Repeats text `count` times (clamped to 0..10000) with an optional separator. */
export function repeatString(text: string, count: number, separator = ''): string {
	if (!Number.isFinite(count) || count <= 0) {
		return ''
	}
	const safeCount = Math.min(Math.floor(count), 10000)
	if (separator === '') {
		return text.repeat(safeCount)
	}
	return Array.from({ length: safeCount }, () => text).join(separator)
}

/** Extracts a substring using start and optional end indices, reporting clamped bounds. */
export function extractSubstring(text: string, start: number, end?: number): SubstringResult {
	const len = text.length
	const rawStart = Number.isFinite(start) ? Math.floor(start) : 0
	const rawEnd = end !== undefined && Number.isFinite(end) ? Math.floor(end) : len

	const s = Math.max(0, Math.min(rawStart, len))
	const e = Math.max(0, Math.min(rawEnd, len))
	const clampedStart = Math.min(s, e)
	const clampedEnd = Math.max(s, e)

	return {
		output: text.substring(clampedStart, clampedEnd),
		clampedStart,
		clampedEnd,
	}
}

/** Pads the start of text (or each line) to `targetLength` using `padString`. */
export function padStartString(
	text: string,
	targetLength: number,
	padString = ' ',
	perLine = false
): string {
	const len = Number.isFinite(targetLength) ? Math.max(0, Math.floor(targetLength)) : 0
	const fill = padString === '' ? ' ' : padString
	if (perLine) {
		return text.split('\n').map(line => line.padStart(len, fill)).join('\n')
	}
	return text.padStart(len, fill)
}

/** Pads the end of text (or each line) to `targetLength` using `padString`. */
export function padEndString(
	text: string,
	targetLength: number,
	padString = ' ',
	perLine = false
): string {
	const len = Number.isFinite(targetLength) ? Math.max(0, Math.floor(targetLength)) : 0
	const fill = padString === '' ? ' ' : padString
	if (perLine) {
		return text.split('\n').map(line => line.padEnd(len, fill)).join('\n')
	}
	return text.padEnd(len, fill)
}
