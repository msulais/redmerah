const SMALL_WORDS = new Set([
	'a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'in',
	'nor', 'of', 'on', 'or', 'per', 'the', 'to', 'up', 'via',
])

/** Converts text to uppercase, optionally using a BCP 47 locale. */
export function toUpperCase(text: string, locale?: string): string {
	if (locale && locale.trim() !== '') {
		try {
			return text.toLocaleUpperCase(locale.trim())
		}
		catch {
			return text.toUpperCase()
		}
	}
	return text.toUpperCase()
}

/** Converts text to lowercase, optionally using a BCP 47 locale. */
export function toLowerCase(text: string, locale?: string): string {
	if (locale && locale.trim() !== '') {
		try {
			return text.toLocaleLowerCase(locale.trim())
		}
		catch {
			return text.toLowerCase()
		}
	}
	return text.toLowerCase()
}

/** Inverts the letter case of each Unicode character in text. */
export function toToggleCase(text: string): string {
	let result = ''
	for (const char of text) {
		const lower = char.toLowerCase()
		const upper = char.toUpperCase()
		if (char === lower && char !== upper) {
			result += upper
		}
		else if (char === upper && char !== lower) {
			result += lower
		}
		else {
			result += char
		}
	}
	return result
}

/** Converts text to sentence case, capitalizing the first letter of each sentence. */
export function toSentenceCase(text: string): string {
	const lowered = text.toLowerCase()
	let capitalizeNext = true
	let result = ''

	for (const char of lowered) {
		if (capitalizeNext && /\p{L}/u.test(char)) {
			result += char.toUpperCase()
			capitalizeNext = false
		}
		else {
			result += char
			if (char === '.' || char === '!' || char === '?' || char === '\n') {
				capitalizeNext = true
			}
		}
	}

	return result
}

/** Converts text to title case, optionally keeping minor English words lowercase. */
export function toTitleCase(text: string, smartSmallWords = false): string {
	const words = text.split(/(\s+)/)
	const nonSpaceIndices: number[] = []

	for (let i = 0; i < words.length; i++) {
		if (words[i] && !/^\s+$/.test(words[i]!)) {
			nonSpaceIndices.push(i)
		}
	}

	const firstWordIdx = nonSpaceIndices[0]
	const lastWordIdx = nonSpaceIndices[nonSpaceIndices.length - 1]

	return words.map((token, idx) => {
		if (!token || /^\s+$/.test(token)) {
			return token
		}

		const lower = token.toLowerCase()
		const isEdge = idx === firstWordIdx || idx === lastWordIdx
		if (smartSmallWords && !isEdge && SMALL_WORDS.has(lower)) {
			return lower
		}

		const chars = Array.from(lower)
		const first = chars[0]
		if (!first) {
			return lower
		}
		return first.toUpperCase() + chars.slice(1).join('')
	}).join('')
}

function splitIdentifierWords(line: string): string[] {
	return line
		.replace(/([a-z0-9])([A-Z])/g, '$1 $2')
		.replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
		.split(/[^\p{L}\p{N}]+/u)
		.filter(Boolean)
}

/** Converts text (spaces, camelCase, PascalCase, kebab-case) to snake_case. */
export function toSnakeCase(text: string): string {
	return text
		.split('\n')
		.map(line => splitIdentifierWords(line).map(w => w.toLowerCase()).join('_'))
		.join('\n')
}

/** Converts text (spaces, camelCase, PascalCase, snake_case) to kebab-case. */
export function toKebabCase(text: string): string {
	return text
		.split('\n')
		.map(line => splitIdentifierWords(line).map(w => w.toLowerCase()).join('-'))
		.join('\n')
}

/** Converts text (spaces, camelCase, snake_case, kebab-case) to PascalCase. */
export function toPascalCase(text: string): string {
	return text
		.split('\n')
		.map(line => splitIdentifierWords(line).map(w => {
			const lower = w.toLowerCase()
			const chars = Array.from(lower)
			const first = chars[0]
			return first ? first.toUpperCase() + chars.slice(1).join('') : lower
		}).join(''))
		.join('\n')
}

/** Converts text (spaces, PascalCase, snake_case, kebab-case) to camelCase. */
export function toCamelCase(text: string): string {
	return text
		.split('\n')
		.map(line => splitIdentifierWords(line).map((w, idx) => {
			const lower = w.toLowerCase()
			if (idx === 0) {
				return lower
			}
			const chars = Array.from(lower)
			const first = chars[0]
			return first ? first.toUpperCase() + chars.slice(1).join('') : lower
		}).join(''))
		.join('\n')
}
