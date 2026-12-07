export type UnescapeResult = {
	output: string
	error?: string
}

const SIMPLE_ESCAPES: Record<string, string> = {
	'\\': '\\',
	'\'': '\'',
	'"' : '"',
	n   : '\n',
	r   : '\r',
	t   : '\t',
	b   : '\b',
	f   : '\f',
	v   : '\v',
	'0' : '\0',
}

/**
 * Unescapes JavaScript string escape sequences (`\n`, `\r`, `\t`, `\b`, `\f`, `\v`,
 * `\0`, `\\`, `\'`, `\"`, `\xHH`, `\uHHHH`, `\u{H...}`). Returns the first syntax
 * error if a malformed escape is encountered while keeping malformed tokens literal.
 */
export function unescapeJsString(raw: string): UnescapeResult {
	let output = ''
	let error: string | undefined
	let i = 0

	while (i < raw.length) {
		const ch = raw[i]!
		if (ch !== '\\') {
			output += ch
			i++
			continue
		}

		if (i + 1 >= raw.length) {
			error ??= 'Trailing backslash at end of string'
			output += '\\'
			break
		}

		const next = raw[i + 1]!

		if (next in SIMPLE_ESCAPES) {
			output += SIMPLE_ESCAPES[next]!
			i += 2
			continue
		}

		if (next === 'x') {
			const hex = raw.slice(i + 2, i + 4)
			if (/^[0-9a-fA-F]{2}$/.test(hex)) {
				output += String.fromCharCode(Number.parseInt(hex, 16))
				i += 4
			}
			else {
				error ??= `Invalid hex escape "\\x${hex}" at index ${i}`
				output += '\\x'
				i += 2
			}
			continue
		}

		if (next === 'u') {
			if (raw[i + 2] === '{') {
				const closeIdx = raw.indexOf('}', i + 3)
				if (closeIdx === -1) {
					error ??= `Unterminated Unicode escape at index ${i}`
					output += '\\u{'
					i += 3
					continue
				}
				const hex = raw.slice(i + 3, closeIdx)
				if (/^[0-9a-fA-F]+$/.test(hex)) {
					const cp = Number.parseInt(hex, 16)
					if (cp <= 0x10ffff) {
						output += String.fromCodePoint(cp)
						i = closeIdx + 1
						continue
					}
					error ??= `Unicode code point out of range "\\u{${hex}}" at index ${i}`
				}
				else {
					error ??= `Invalid Unicode escape "\\u{${hex}}" at index ${i}`
				}
				output += raw.slice(i, closeIdx + 1)
				i = closeIdx + 1
				continue
			}

			const hex = raw.slice(i + 2, i + 6)
			if (/^[0-9a-fA-F]{4}$/.test(hex)) {
				output += String.fromCharCode(Number.parseInt(hex, 16))
				i += 6
			}
			else {
				error ??= `Invalid Unicode escape "\\u${hex}" at index ${i}`
				output += '\\u'
				i += 2
			}
			continue
		}

		// Unknown escape: keep the escaped character as JS does for non-special escapes
		output += next
		i += 2
	}

	return error ? { output, error } : { output }
}

/**
 * Escapes backslashes, common control characters, and lone UTF-16 surrogates into
 * JavaScript escape sequences so the text round-trips cleanly when JS escapes are enabled.
 */
export function escapeJsString(text: string): string {
	let output = ''

	for (let i = 0; i < text.length; i++) {
		const code = text.charCodeAt(i)
		if (code === 0x5c) {
			output += '\\\\'
		}
		else if (code === 0x0a) {
			output += '\\n'
		}
		else if (code === 0x0d) {
			output += '\\r'
		}
		else if (code === 0x09) {
			output += '\\t'
		}
		else if (code === 0x08) {
			output += '\\b'
		}
		else if (code === 0x0c) {
			output += '\\f'
		}
		else if (code === 0x0b) {
			output += '\\v'
		}
		else if (code === 0x00) {
			output += '\\0'
		}
		else if (code >= 0xd800 && code <= 0xdbff) {
			const next = i + 1 < text.length ? text.charCodeAt(i + 1) : 0
			if (next >= 0xdc00 && next <= 0xdfff) {
				output += text[i]! + text[i + 1]!
				i++
			}
			else {
				output += `\\u${code.toString(16).toUpperCase().padStart(4, '0')}`
			}
		}
		else if (code >= 0xdc00 && code <= 0xdfff) {
			output += `\\u${code.toString(16).toUpperCase().padStart(4, '0')}`
		}
		else {
			output += text[i]!
		}
	}

	return output
}
