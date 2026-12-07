export type WordFrequency = {
	word: string
	count: number
}

export type WordStats = {
	total: number
	unique: number
	avgLength: number
	frequencies: WordFrequency[]
}

export type CharStats = {
	utf16Length: number
	codePoints: number
	graphemes: number
	withoutWhitespace: number
	utf8Bytes: number
}

export type LineEndingType = 'LF' | 'CRLF' | 'Mixed' | 'None'

export type LineStats = {
	total: number
	nonEmpty: number
	empty: number
	longest: number
	shortest: number
	lineEnding: LineEndingType
}

export type WidthStats = {
	totalWidth: number
	maxLineWidth: number
	lineWidths: number[]
}

export type CharCodeEntry = {
	index: number
	char: string
	utf16: number
	codePoint: number
	hex: string
	binary: string
}

export type DecodeCharCodesResult = {
	output: string
	error?: string
}

export type LoneSurrogate = {
	index: number
	codeUnit: number
	hex: string
	kind: 'high' | 'low'
}

export type WellFormedResult = {
	isWellFormed: boolean
	fixed: string
	loneSurrogates: LoneSurrogate[]
}

/** Counts words, unique words, average word length, and sorted word frequencies. */
export function analyzeWords(text: string): WordStats {
	const matches = text.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) ?? []
	const counts = new Map<string, number>()
	let totalChars = 0

	for (const word of matches) {
		totalChars += Array.from(word).length
		const key = word.toLowerCase()
		counts.set(key, (counts.get(key) ?? 0) + 1)
	}

	const frequencies: WordFrequency[] = Array.from(counts.entries())
		.map(([word, count]) => ({ word, count }))
		.sort((a, b) => b.count - a.count || a.word.localeCompare(b.word))

	return {
		total: matches.length,
		unique: counts.size,
		avgLength: matches.length > 0 ? Number((totalChars / matches.length).toFixed(2)) : 0,
		frequencies,
	}
}

/** Computes UTF-16, Unicode code point, grapheme cluster, non-whitespace, and UTF-8 byte counts. */
export function analyzeChars(text: string): CharStats {
	const codePoints = Array.from(text).length
	const withoutWhitespace = Array.from(text.replace(/\s+/gu, '')).length
	const utf8Bytes = new TextEncoder().encode(text).length

	let graphemes = codePoints
	if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
		const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
		graphemes = 0
		for (const _ of segmenter.segment(text)) {
			graphemes++
		}
	}

	return {
		utf16Length: text.length,
		codePoints,
		graphemes,
		withoutWhitespace,
		utf8Bytes,
	}
}

/** Computes line counts, longest/shortest line length, and detected line-ending style. */
export function analyzeLines(text: string): LineStats {
	if (text === '') {
		return {
			total: 0,
			nonEmpty: 0,
			empty: 0,
			longest: 0,
			shortest: 0,
			lineEnding: 'None',
		}
	}

	const hasCRLF = text.includes('\r\n')
	const hasLF = text.replace(/\r\n/g, '').includes('\n')
	let lineEnding: LineEndingType = 'None'
	if (hasCRLF && hasLF) {
		lineEnding = 'Mixed'
	}
	else if (hasCRLF) {
		lineEnding = 'CRLF'
	}
	else if (hasLF) {
		lineEnding = 'LF'
	}

	const lines = text.split(/\r?\n/)
	let nonEmpty = 0
	let longest = 0
	let shortest = Infinity

	for (const line of lines) {
		const len = Array.from(line).length
		if (line.trim().length > 0) {
			nonEmpty++
		}
		if (len > longest) {
			longest = len
		}
		if (len < shortest) {
			shortest = len
		}
	}

	return {
		total: lines.length,
		nonEmpty,
		empty: lines.length - nonEmpty,
		longest,
		shortest: shortest === Infinity ? 0 : shortest,
		lineEnding,
	}
}

function isZeroWidthCodePoint(cp: number): boolean {
	// Control characters, DEL, C1 controls
	if (cp <= 0x1f || (cp >= 0x7f && cp <= 0x9f)) {
		return true
	}
	// Combining diacritical marks & variation selectors & zero-width joiners
	if (
		(cp >= 0x0300 && cp <= 0x036f)
		|| (cp >= 0x1ab0 && cp <= 0x1aff)
		|| (cp >= 0x1dc0 && cp <= 0x1dff)
		|| (cp >= 0x200b && cp <= 0x200f)
		|| (cp >= 0x202a && cp <= 0x202e)
		|| (cp >= 0x2060 && cp <= 0x206f)
		|| (cp >= 0x20d0 && cp <= 0x20ff)
		|| (cp >= 0xfe00 && cp <= 0xfe0f)
		|| (cp >= 0xfe20 && cp <= 0xfe2f)
		|| cp === 0xfeff
		|| (cp >= 0xe0100 && cp <= 0xe01ef)
	) {
		return true
	}
	return false
}

function isFullWidthCodePoint(cp: number): boolean {
	if (cp < 0x1100) {
		return false
	}
	return (
		cp <= 0x115f
		|| cp === 0x2329
		|| cp === 0x232a
		|| (cp >= 0x2e80 && cp <= 0x3247 && cp !== 0x303f)
		|| (cp >= 0x3250 && cp <= 0x4dbf)
		|| (cp >= 0x4e00 && cp <= 0xa4c6)
		|| (cp >= 0xa960 && cp <= 0xa97c)
		|| (cp >= 0xac00 && cp <= 0xd7a3)
		|| (cp >= 0xf900 && cp <= 0xfaff)
		|| (cp >= 0xfe10 && cp <= 0xfe19)
		|| (cp >= 0xfe30 && cp <= 0xfe6b)
		|| (cp >= 0xff01 && cp <= 0xff60)
		|| (cp >= 0xffe0 && cp <= 0xffe6)
		|| (cp >= 0x1b000 && cp <= 0x1b001)
		|| (cp >= 0x1f200 && cp <= 0x1f251)
		|| (cp >= 0x1f300 && cp <= 0x1faff)
		|| (cp >= 0x20000 && cp <= 0x3fffd)
	)
}

function measureLineVisualWidth(line: string): number {
	if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
		const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
		let width = 0
		for (const { segment } of segmenter.segment(line)) {
			if (/\p{Extended_Pictographic}/u.test(segment)) {
				width += 2
				continue
			}
			const cp = segment.codePointAt(0)
			if (cp === undefined || isZeroWidthCodePoint(cp)) {
				continue
			}
			width += isFullWidthCodePoint(cp) ? 2 : 1
		}
		return width
	}

	let width = 0
	for (const char of line) {
		const cp = char.codePointAt(0)
		if (cp === undefined || isZeroWidthCodePoint(cp)) {
			continue
		}
		width += isFullWidthCodePoint(cp) ? 2 : 1
	}
	return width
}

/** Measures terminal / East Asian visual column width (total and per-line maximum). */
export function measureStringWidth(text: string): WidthStats {
	if (text === '') {
		return { totalWidth: 0, maxLineWidth: 0, lineWidths: [] }
	}

	const lines = text.split(/\r?\n/)
	const lineWidths = lines.map(measureLineVisualWidth)
	let totalWidth = 0
	let maxLineWidth = 0

	for (const w of lineWidths) {
		totalWidth += w
		if (w > maxLineWidth) {
			maxLineWidth = w
		}
	}

	return { totalWidth, maxLineWidth, lineWidths }
}

/** Extracts UTF-16 code unit, Unicode code point, hex, and binary values for each character. */
export function inspectCharCodes(text: string, limit = 500): CharCodeEntry[] {
	const entries: CharCodeEntry[] = []
	let index = 0

	for (const char of text) {
		if (entries.length >= limit) {
			break
		}
		const codePoint = char.codePointAt(0) ?? 0
		const utf16 = char.charCodeAt(0)
		entries.push({
			index,
			char,
			utf16,
			codePoint,
			hex: `U+${codePoint.toString(16).toUpperCase().padStart(4, '0')}`,
			binary: codePoint.toString(2).padStart(8, '0'),
		})
		index += char.length
	}

	return entries
}

export type CharCodeInlineFormat = 'utf16' | 'codepoint' | 'hex' | 'binary'

/** Formats text as a separator-delimited inline list of UTF-16, code point, hex, or binary values. */
export function formatCharCodesInline(
	text: string,
	format: CharCodeInlineFormat,
	separator = ' '
): string {
	if (text === '') {
		return ''
	}

	if (format === 'utf16') {
		const units: string[] = []
		for (let i = 0; i < text.length; i++) {
			units.push(String(text.charCodeAt(i)))
		}
		return units.join(separator)
	}

	const parts: string[] = []
	for (const char of text) {
		const cp = char.codePointAt(0) ?? 0
		if (format === 'codepoint') {
			parts.push(String(cp))
		}
		else if (format === 'hex') {
			parts.push(`U+${cp.toString(16).toUpperCase().padStart(4, '0')}`)
		}
		else {
			parts.push(cp.toString(2).padStart(8, '0'))
		}
	}
	return parts.join(separator)
}

/** Decodes space/comma-separated decimal, `0x...`, or `U+...` code points into a string. */
export function decodeCharCodes(input: string): DecodeCharCodesResult {
	const trimmed = input.trim()
	if (trimmed === '') {
		return { output: '' }
	}

	const tokens = trimmed.split(/[\s,]+/).filter(Boolean)
	const chars: string[] = []

	for (const token of tokens) {
		let cp: number
		if (/^u\+[0-9a-f]+$/i.test(token)) {
			cp = Number.parseInt(token.slice(2), 16)
		}
		else if (/^0x[0-9a-f]+$/i.test(token)) {
			cp = Number.parseInt(token.slice(2), 16)
		}
		else if (/^\d+$/.test(token)) {
			cp = Number.parseInt(token, 10)
		}
		else {
			return { output: '', error: `Invalid code token: "${token}"` }
		}

		if (!Number.isInteger(cp) || cp < 0 || cp > 0x10ffff) {
			return { output: '', error: `Code point out of range: "${token}"` }
		}

		chars.push(String.fromCodePoint(cp))
	}

	return { output: chars.join('') }
}

/** Replaces `\uXXXX` and `\u{XXXXX}` escape sequences so users can input lone surrogates. */
export function parseUnicodeEscapes(text: string): string {
	return text
		.replace(/\\u\{([0-9a-fA-F]{1,6})\}/g, (_, hex: string) => {
			const cp = Number.parseInt(hex, 16)
			return cp <= 0x10ffff ? String.fromCodePoint(cp) : _
		})
		.replace(/\\u([0-9a-fA-F]{4})/g, (_, hex: string) => (
			String.fromCharCode(Number.parseInt(hex, 16))
		))
}

/** Checks whether text is UTF-16 well-formed, lists any lone surrogates, and returns repaired text. */
export function checkWellFormed(text: string): WellFormedResult {
	const loneSurrogates: LoneSurrogate[] = []

	for (let i = 0; i < text.length; i++) {
		const code = text.charCodeAt(i)
		if (code >= 0xd800 && code <= 0xdbff) {
			const next = i + 1 < text.length ? text.charCodeAt(i + 1) : 0
			if (next >= 0xdc00 && next <= 0xdfff) {
				i++
			}
			else {
				loneSurrogates.push({
					index: i,
					codeUnit: code,
					hex: `0x${code.toString(16).toUpperCase().padStart(4, '0')}`,
					kind: 'high',
				})
			}
		}
		else if (code >= 0xdc00 && code <= 0xdfff) {
			loneSurrogates.push({
				index: i,
				codeUnit: code,
				hex: `0x${code.toString(16).toUpperCase().padStart(4, '0')}`,
				kind: 'low',
			})
		}
	}

	const isWellFormed = typeof text.isWellFormed === 'function'
		? text.isWellFormed()
		: loneSurrogates.length === 0

	const fixed = typeof text.toWellFormed === 'function'
		? text.toWellFormed()
		: (() => {
			let out = ''
			for (let i = 0; i < text.length; i++) {
				const code = text.charCodeAt(i)
				if (code >= 0xd800 && code <= 0xdbff) {
					const next = i + 1 < text.length ? text.charCodeAt(i + 1) : 0
					if (next >= 0xdc00 && next <= 0xdfff) {
						out += text[i]! + text[i + 1]!
						i++
					}
					else {
						out += '\uFFFD'
					}
				}
				else if (code >= 0xdc00 && code <= 0xdfff) {
					out += '\uFFFD'
				}
				else {
					out += text[i]!
				}
			}
			return out
		})()

	return { isWellFormed, fixed, loneSurrogates }
}
