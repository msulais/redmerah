export const ToolCategory = {
	Case   : 'case',
	Edit   : 'edit',
	Search : 'search',
	Inspect: 'inspect',
} as const

export type ToolCategory = (typeof ToolCategory)[keyof typeof ToolCategory]

export const ToolId = {
	Uppercase    : 'uppercase',
	Lowercase    : 'lowercase',
	Togglecase   : 'togglecase',
	Sentencecase : 'sentencecase',
	Titlecase    : 'titlecase',
	Snakecase    : 'snakecase',
	Kebabcase    : 'kebabcase',
	Pascalcase   : 'pascalcase',
	Camelcase    : 'camelcase',
	Split        : 'split',
	Replace      : 'replace',
	Base64       : 'base64',
	Repeat       : 'repeat',
	Substring    : 'substring',
	Padstart     : 'padstart',
	Padend       : 'padend',
	Find         : 'find',
	Findindex    : 'findindex',
	LocaleCompare: 'localeCompare',
	Words        : 'words',
	Chars        : 'chars',
	Line         : 'line',
	Width        : 'width',
	Charcode     : 'charcode',
	Wellformed   : 'wellformed',
} as const

export type ToolId = (typeof ToolId)[keyof typeof ToolId]

export type ToolDefinition = {
	id: ToolId
	label: string
	category: ToolCategory
	description: string
	keywords: readonly string[]
}

export const TOOL_CATEGORIES: readonly { id: ToolCategory, label: string }[] = [
	{ id: ToolCategory.Case, label: 'Case Transform' },
	{ id: ToolCategory.Edit, label: 'Edit & Transform' },
	{ id: ToolCategory.Search, label: 'Search & Compare' },
	{ id: ToolCategory.Inspect, label: 'Inspect & Metrics' },
]

/** All 25 string manipulation tool definitions. */
export const TOOLS: readonly ToolDefinition[] = [
	{
		id: ToolId.Uppercase,
		label: 'Uppercase',
		category: ToolCategory.Case,
		description: 'Convert all letters to UPPERCASE.',
		keywords: ['upper', 'caps', 'capital', 'toUpperCase'],
	},
	{
		id: ToolId.Lowercase,
		label: 'Lowercase',
		category: ToolCategory.Case,
		description: 'Convert all letters to lowercase.',
		keywords: ['lower', 'small', 'toLowerCase'],
	},
	{
		id: ToolId.Togglecase,
		label: 'Toggle Case',
		category: ToolCategory.Case,
		description: 'Invert the case of every letter.',
		keywords: ['invert', 'swap', 'reverse', 'togglecase'],
	},
	{
		id: ToolId.Sentencecase,
		label: 'Sentence Case',
		category: ToolCategory.Case,
		description: 'Capitalize the first letter of each sentence.',
		keywords: ['sentence', 'capitalize', 'sentencecase'],
	},
	{
		id: ToolId.Titlecase,
		label: 'Title Case',
		category: ToolCategory.Case,
		description: 'Capitalize the first letter of each word.',
		keywords: ['title', 'heading', 'words', 'titlecase'],
	},
	{
		id: ToolId.Snakecase,
		label: 'Snake Case',
		category: ToolCategory.Case,
		description: 'Convert text to snake_case identifiers.',
		keywords: ['snake', 'underscore', 'identifier', 'snakecase'],
	},
	{
		id: ToolId.Kebabcase,
		label: 'Kebab Case',
		category: ToolCategory.Case,
		description: 'Convert text to kebab-case slugs.',
		keywords: ['kebab', 'hyphen', 'dash', 'slug', 'kebab-case'],
	},
	{
		id: ToolId.Pascalcase,
		label: 'Pascal Case',
		category: ToolCategory.Case,
		description: 'Convert text to PascalCase identifiers.',
		keywords: ['pascal', 'uppercamel', 'class', 'pascal-case'],
	},
	{
		id: ToolId.Camelcase,
		label: 'Camel Case',
		category: ToolCategory.Case,
		description: 'Convert text to camelCase identifiers.',
		keywords: ['camel', 'variable', 'identifier', 'camel-case'],
	},
	{
		id: ToolId.Replace,
		label: 'Replace',
		category: ToolCategory.Edit,
		description: 'Find and replace text with literal or regex matching.',
		keywords: ['replace', 'replaceAll', 'substitute', 'regex'],
	},
	{
		id: ToolId.Split,
		label: 'Split',
		category: ToolCategory.Edit,
		description: 'Split text into parts by delimiter or regex.',
		keywords: ['split', 'tokenize', 'delimiter', 'array'],
	},
	{
		id: ToolId.Base64,
		label: 'Base64',
		category: ToolCategory.Edit,
		description: 'Encode or decode UTF-8 Base64 and URL-safe Base64.',
		keywords: ['base64', 'encode', 'decode', 'btoa', 'atob'],
	},
	{
		id: ToolId.Repeat,
		label: 'Repeat',
		category: ToolCategory.Edit,
		description: 'Repeat text N times with an optional separator.',
		keywords: ['repeat', 'duplicate', 'multiply'],
	},
	{
		id: ToolId.Substring,
		label: 'Substring',
		category: ToolCategory.Edit,
		description: 'Extract a range of characters by start and end index.',
		keywords: ['substring', 'slice', 'extract', 'range'],
	},
	{
		id: ToolId.Padstart,
		label: 'Pad Start',
		category: ToolCategory.Edit,
		description: 'Pad the start of text or each line to a target length.',
		keywords: ['padstart', 'pad', 'prefix', 'align'],
	},
	{
		id: ToolId.Padend,
		label: 'Pad End',
		category: ToolCategory.Edit,
		description: 'Pad the end of text or each line to a target length.',
		keywords: ['padend', 'pad', 'suffix', 'align'],
	},
	{
		id: ToolId.Find,
		label: 'Find',
		category: ToolCategory.Search,
		description: 'Search occurrences and check includes, startsWith, endsWith.',
		keywords: ['find', 'search', 'match', 'includes', 'regex'],
	},
	{
		id: ToolId.Findindex,
		label: 'Find Index',
		category: ToolCategory.Search,
		description: 'Locate indexOf, lastIndexOf, and all match offsets.',
		keywords: ['findindex', 'indexOf', 'lastIndexOf', 'position', 'offset'],
	},
	{
		id: ToolId.LocaleCompare,
		label: 'Locale Compare',
		category: ToolCategory.Search,
		description: 'Compare two strings with locale and collation options.',
		keywords: ['localeCompare', 'compare', 'sort', 'collator'],
	},
	{
		id: ToolId.Words,
		label: 'Words',
		category: ToolCategory.Inspect,
		description: 'Count words, unique words, average length, and frequencies.',
		keywords: ['words', 'count', 'frequency', 'stats'],
	},
	{
		id: ToolId.Chars,
		label: 'Chars',
		category: ToolCategory.Inspect,
		description: 'Count UTF-16 units, code points, graphemes, and UTF-8 bytes.',
		keywords: ['chars', 'characters', 'length', 'bytes', 'grapheme'],
	},
	{
		id: ToolId.Line,
		label: 'Line',
		category: ToolCategory.Inspect,
		description: 'Count total, non-empty, empty lines, and line endings.',
		keywords: ['line', 'lines', 'newline', 'crlf', 'lf'],
	},
	{
		id: ToolId.Width,
		label: 'Width',
		category: ToolCategory.Inspect,
		description: 'Measure terminal visual column width (CJK & emoji aware).',
		keywords: ['width', 'columns', 'east asian', 'cjk', 'terminal'],
	},
	{
		id: ToolId.Charcode,
		label: 'Char Code',
		category: ToolCategory.Inspect,
		description: 'Inspect UTF-16/Unicode code points or decode codes to text.',
		keywords: ['charcode', 'charCodeAt', 'codePointAt', 'unicode', 'hex'],
	},
	{
		id: ToolId.Wellformed,
		label: 'Well-Formed',
		category: ToolCategory.Inspect,
		description: 'Check isWellFormed() for lone UTF-16 surrogates and repair.',
		keywords: ['wellformed', 'isWellFormed', 'toWellFormed', 'surrogate', 'utf16'],
	},
]

const TOOL_MAP = new Map<string, ToolDefinition>(TOOLS.map(t => [t.id, t]))

/** Checks whether a string is a valid `ToolId`. */
export function isToolId(value: string | null | undefined): value is ToolId {
	return typeof value === 'string' && TOOL_MAP.has(value)
}

/** Returns the `ToolDefinition` for the given `ToolId`. */
export function getToolDefinition(id: ToolId): ToolDefinition {
	return TOOL_MAP.get(id) ?? TOOLS[0]!
}
