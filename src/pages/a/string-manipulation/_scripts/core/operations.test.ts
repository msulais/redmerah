import { describe, expect, it } from 'vitest'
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
} from './case.js'
import {
	decodeBase64,
	encodeBase64,
	extractSubstring,
	padEndString,
	padStartString,
	repeatString,
	replaceString,
	splitString,
} from './edit.js'
import {
	compareLocaleStrings,
	findInString,
	findIndexInString,
} from './search.js'
import { escapeJsString, unescapeJsString } from './escapes.js'
import {
	analyzeChars,
	analyzeLines,
	analyzeWords,
	checkWellFormed,
	decodeCharCodes,
	formatCharCodesInline,
	inspectCharCodes,
	measureStringWidth,
	parseUnicodeEscapes,
} from './inspect.js'

describe('case transforms', () => {
	it('handles uppercase and lowercase with optional locale', () => {
		expect(toUpperCase('hello world')).toBe('HELLO WORLD')
		expect(toLowerCase('HELLO WORLD')).toBe('hello world')
		expect(toUpperCase('istanbul', 'tr-TR')).toBe('İSTANBUL')
		expect(toLowerCase('İSTANBUL', 'tr-TR')).toBe('istanbul')
	})

	it('toggles case per letter', () => {
		expect(toToggleCase('HeLLo 123!')).toBe('hEllO 123!')
	})

	it('converts to sentence case', () => {
		expect(toSentenceCase('hELLO wORLD. tHIS IS a TEST! wHY?\nnext line.')).toBe(
			'Hello world. This is a test! Why?\nNext line.'
		)
	})

	it('converts to title case with optional smart small words', () => {
		expect(toTitleCase('the quick brown fox of the forest')).toBe(
			'The Quick Brown Fox Of The Forest'
		)
		expect(toTitleCase('the quick brown fox of the forest', true)).toBe(
			'The Quick Brown Fox of the Forest'
		)
	})

	it('converts mixed formats to snake_case', () => {
		expect(toSnakeCase('helloWorld')).toBe('hello_world')
		expect(toSnakeCase('XMLHttpRequest')).toBe('xml_http_request')
		expect(toSnakeCase('Hello-World  Foo!')).toBe('hello_world_foo')
	})

	it('converts mixed formats to kebab-case, PascalCase, and camelCase', () => {
		expect(toKebabCase('helloWorld')).toBe('hello-world')
		expect(toKebabCase('XMLHttpRequest')).toBe('xml-http-request')
		expect(toKebabCase('Hello_World  Foo!')).toBe('hello-world-foo')

		expect(toPascalCase('hello_world-foo')).toBe('HelloWorldFoo')
		expect(toPascalCase('XMLHttpRequest')).toBe('XmlHttpRequest')

		expect(toCamelCase('Hello_World-foo')).toBe('helloWorldFoo')
		expect(toCamelCase('XMLHttpRequest')).toBe('xmlHttpRequest')
	})
})

describe('edit operations', () => {
	it('splits by literal delimiter, regex, and limit', () => {
		expect(splitString('a,b,c', { delimiter: ',' }).items).toEqual(['a', 'b', 'c'])
		expect(splitString('a,b,c', { delimiter: ',', limit: 2 }).items).toEqual(['a', 'b'])
		expect(splitString('a1b2c', { delimiter: '\\d', useRegex: true }).items).toEqual([
			'a', 'b', 'c',
		])
		expect(splitString('abc', { delimiter: '[', useRegex: true }).error).toBeDefined()
	})

	it('replaces literal and regex matches with count', () => {
		expect(replaceString('foo bar foo', {
			search: 'foo',
			replacement: 'baz',
			replaceAll: true,
		})).toEqual({ output: 'baz bar baz', count: 2 })

		expect(replaceString('Foo bar foo', {
			search: 'foo',
			replacement: 'baz',
			replaceAll: false,
			caseSensitive: false,
		})).toEqual({ output: 'baz bar foo', count: 1 })

		expect(replaceString('a1 b2', {
			search: '(\\w)(\\d)',
			replacement: '$2$1',
			useRegex: true,
		})).toEqual({ output: '1a 2b', count: 2 })
	})

	it('encodes and decodes UTF-8 and URL-safe Base64', () => {
		const encoded = encodeBase64('Hello 世界 🌍')
		expect(encoded.error).toBeUndefined()
		expect(decodeBase64(encoded.output).output).toBe('Hello 世界 🌍')

		const urlSafe = encodeBase64('subjects?_d=1', true)
		expect(urlSafe.output).not.toMatch(/[+/=]/)
		expect(decodeBase64(urlSafe.output, true).output).toBe('subjects?_d=1')

		expect(decodeBase64('!!!not-base64!!!').error).toBeDefined()
	})

	it('repeats strings with optional separator', () => {
		expect(repeatString('ha', 3)).toBe('hahaha')
		expect(repeatString('ha', 3, '-')).toBe('ha-ha-ha')
		expect(repeatString('ha', 0)).toBe('')
	})

	it('extracts substrings with clamped bounds', () => {
		expect(extractSubstring('abcdef', 1, 4)).toEqual({
			output: 'bcd',
			clampedStart: 1,
			clampedEnd: 4,
		})
		expect(extractSubstring('abcdef', 4, 1).output).toBe('bcd')
	})

	it('pads start and end globally or per line', () => {
		expect(padStartString('42', 5, '0')).toBe('00042')
		expect(padEndString('42', 5, '.')).toBe('42...')
		expect(padStartString('1\n22', 3, '0', true)).toBe('001\n022')
		expect(padEndString('a\nbb', 3, '_', true)).toBe('a__\nbb_')
	})
})

describe('search and compare operations', () => {
	it('finds literal and regex matches and boundary flags', () => {
		const res = findInString('Hello world hello', {
			query: 'hello',
			caseSensitive: false,
		})
		expect(res.matches).toHaveLength(2)
		expect(res.includes).toBe(true)
		expect(res.startsWith).toBe(true)
		expect(res.endsWith).toBe(true)
	})

	it('finds first, last, and all indices from offset', () => {
		const res = findIndexInString('banana', { query: 'na', fromIndex: 0 })
		expect(res.indexOf).toBe(2)
		expect(res.lastIndexOf).toBe(4)
		expect(res.allIndices.map(m => m.start)).toEqual([2, 4])

		const offsetRes = findIndexInString('banana', { query: 'na', fromIndex: 3 })
		expect(offsetRes.indexOf).toBe(4)
	})

	it('compares strings with localeCompare options', () => {
		expect(compareLocaleStrings('a', 'b', { locale: 'en' }).result).toBe(-1)
		expect(compareLocaleStrings('file2', 'file10', {
			locale: 'en',
			numeric: true,
		}).result).toBe(-1)
		expect(compareLocaleStrings('café', 'cafe', {
			locale: 'en',
			sensitivity: 'base',
		}).result).toBe(0)
	})
})

describe('inspect operations', () => {
	it('analyzes words and frequencies', () => {
		const stats = analyzeWords('Hello world! Hello, Redmerah.')
		expect(stats.total).toBe(4)
		expect(stats.unique).toBe(3)
		expect(stats.frequencies[0]).toEqual({ word: 'hello', count: 2 })
	})

	it('analyzes characters across UTF-16, code points, graphemes, and UTF-8 bytes', () => {
		const stats = analyzeChars('A 😀')
		expect(stats.utf16Length).toBe(4)
		expect(stats.codePoints).toBe(3)
		expect(stats.graphemes).toBe(3)
		expect(stats.withoutWhitespace).toBe(2)
		expect(stats.utf8Bytes).toBe(6)
	})

	it('analyzes lines and line endings', () => {
		const stats = analyzeLines('one\n\nthree')
		expect(stats.total).toBe(3)
		expect(stats.nonEmpty).toBe(2)
		expect(stats.empty).toBe(1)
		expect(stats.longest).toBe(5)
		expect(stats.shortest).toBe(0)
		expect(stats.lineEnding).toBe('LF')
	})

	it('measures terminal visual width for ASCII, CJK, emoji, and combining marks', () => {
		expect(measureStringWidth('abc')).toEqual({
			totalWidth: 3,
			maxLineWidth: 3,
			lineWidths: [3],
		})
		expect(measureStringWidth('世界\nab')).toEqual({
			totalWidth: 6,
			maxLineWidth: 4,
			lineWidths: [4, 2],
		})
		expect(measureStringWidth('e\u0301').totalWidth).toBe(1)
		expect(measureStringWidth('🌍').totalWidth).toBe(2)
	})

	it('inspects and decodes char codes', () => {
		const entries = inspectCharCodes('A😀')
		expect(entries).toHaveLength(2)
		expect(entries[0]!.hex).toBe('U+0041')
		expect(entries[1]!.hex).toBe('U+1F600')

		expect(decodeCharCodes('65 U+0042 0x43').output).toBe('ABC')
		expect(decodeCharCodes('bad').error).toBeDefined()

		expect(formatCharCodesInline('A😀', 'utf16')).toBe('65 55357 56832')
		expect(formatCharCodesInline('A😀', 'codepoint')).toBe('65 128512')
		expect(formatCharCodesInline('A😀', 'hex', ', ')).toBe('U+0041, U+1F600')
		expect(formatCharCodesInline('A', 'binary')).toBe('01000001')
	})

	it('checks and repairs well-formed UTF-16 strings', () => {
		const valid = checkWellFormed('Hello 🌍')
		expect(valid.isWellFormed).toBe(true)
		expect(valid.loneSurrogates).toHaveLength(0)

		const broken = parseUnicodeEscapes('hi\\uD800there')
		const invalid = checkWellFormed(broken)
		expect(invalid.isWellFormed).toBe(false)
		expect(invalid.loneSurrogates).toHaveLength(1)
		expect(invalid.loneSurrogates[0]!.hex).toBe('0xD800')
		expect(invalid.fixed).toBe('hi\uFFFDthere')
	})
})

describe('JS string escapes', () => {
	it('unescapes standard, hex, BMP unicode, astral unicode, and lone surrogates', () => {
		expect(unescapeJsString('a\\nb\\tc\\r\\0\\\\')).toEqual({
			output: 'a\nb\tc\r\0\\',
		})
		expect(unescapeJsString('\\x41\\u0042\\u{1F600}')).toEqual({
			output: 'AB😀',
		})
		const lone = unescapeJsString('hi\\uD800!')
		expect(lone.error).toBeUndefined()
		expect(checkWellFormed(lone.output).isWellFormed).toBe(false)
	})

	it('reports errors on malformed escapes without throwing', () => {
		expect(unescapeJsString('abc\\').error).toBeDefined()
		expect(unescapeJsString('\\xZZ').error).toBeDefined()
		expect(unescapeJsString('\\u12').error).toBeDefined()
		expect(unescapeJsString('\\u{FFFFFF}').error).toBeDefined()
		expect(unescapeJsString('\\u{1234').error).toBeDefined()
	})

	it('escapes control characters, backslashes, and lone surrogates for round-trip', () => {
		const original = 'a\\b\nc\td\uD800😀'
		const escaped = escapeJsString(original)
		expect(escaped).toBe('a\\\\b\\nc\\td\\uD800😀')
		expect(unescapeJsString(escaped).output).toBe(original)
	})
})
