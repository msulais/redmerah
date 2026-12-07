import {
	BrButton,
	BrConfig,
	BrElement,
	BrIcon,
	BrMenu,
	BrMenuItem,
	BrMenuItemDivider,
	BrMenuItemHeader,
	BrMenuItemRadio,
	BrSubMenu,
	BrToolBar,
	BrTooltip,
	Icons,
	State,
} from '@biru/biru-ui'
import type { BrConfigAnimation, BrConfigTheme } from '@biru/biru-ui'
import * as ExternalLinks from '@/enums/external-links.enum.js'
import * as Routes from '@/enums/routes.enum.js'
import logoRedmerah from '@/assets/images/logos/redmerah-logo.svg'
import { APP_STRING_MANIPULATION } from '@/constants/apps.js'
import * as Styles from '../../_styles/styles.enum.js'
import type { AppState } from '../state/app-state.js'

const THEME_OPTIONS: readonly { label: string, value: BrConfigTheme }[] = [
	{ label: 'System', value: BrConfig.Theme.System },
	{ label: 'Light', value: BrConfig.Theme.Light },
	{ label: 'Dark', value: BrConfig.Theme.Dark },
]

const ANIMATION_OPTIONS: readonly { label: string, value: BrConfigAnimation }[] = [
	{ label: 'System', value: BrConfig.Animation.System },
	{ label: 'On', value: BrConfig.Animation.On },
	{ label: 'Off', value: BrConfig.Animation.Off },
]

/** Builds the top application bar with mobile drawer toggle, Info menu, and Settings menu. */
export function createAppBar(state: AppState): BrToolBar {
	const infoMenu = new BrMenu({
		position: BrMenu.Position.BottomEnd,
	}, [
		new BrMenuItemHeader({}, [APP_STRING_MANIPULATION.name]),
		new BrMenuItem({
			leading: new BrIcon(Icons.Share),
			onSelect: async () => {
				if (navigator.share) {
					try {
						await navigator.share({
							title: APP_STRING_MANIPULATION.name,
							text: APP_STRING_MANIPULATION.description,
							url: window.location.href,
						})
						return
					}
					catch {
						// User cancelled or share failed; fall back to copying URL
					}
				}
				await state.copyText(window.location.href, 'App link copied')
			},
		}, ['Share']),
		new BrMenuItem({
			leading: new BrIcon(Icons.Chat),
			href: `mailto:${ExternalLinks.ContactEmail}?subject=${encodeURI(APP_STRING_MANIPULATION.name)}`,
		}, ['Send feedback']),
		new BrMenuItemDivider(),
		new BrMenuItem({
			leading: new BrElement('img', {
				attributes: {
					src: logoRedmerah.src,
					alt: 'Redmerah',
				},
				style: { width: '1.125rem', height: '1.125rem' },
			}),
			href: Routes.Home,
		}, ['Redmerah']),
		new BrMenuItem({
			leading: new BrIcon(Icons.Apps),
			href: Routes.Apps,
		}, ['More apps']),
		new BrMenuItem({
			leading: new BrIcon(Icons.Info),
			href: Routes.About,
		}, ['About us']),
		new BrMenuItem({
			leading: new BrIcon(Icons.Code),
			href: `https://github.com/msulais/redmerah/tree/main/src/pages${APP_STRING_MANIPULATION.link}`,
			target: '_blank',
			rel: 'noopener noreferrer',
		}, ['Repository']),
		new BrMenuItem({
			leading: new BrIcon(Icons.Favorite),
			href: ExternalLinks.Donate,
			target: '_blank',
			rel: 'noopener noreferrer',
		}, ['Donate']),
	])

	const settingsMenu = new BrMenu({
		position: BrMenu.Position.BottomEnd,
	}, [
		new BrSubMenu({
			label: 'Theme',
			leading: new BrIcon(Icons.LightMode),
		}, THEME_OPTIONS.map(opt => new BrMenuItemRadio({
			name: 'app-theme',
			value: opt.value,
			checked: State.computed(() => state.theme.value === opt.value),
			onChange: checked => {
				if (checked) {
					state.setTheme(opt.value)
				}
			},
		}, [opt.label]))),
		new BrSubMenu({
			label: 'Animation',
			leading: new BrIcon(Icons.Animation),
		}, ANIMATION_OPTIONS.map(opt => new BrMenuItemRadio({
			name: 'app-animation',
			value: opt.value,
			checked: State.computed(() => state.animation.value === opt.value),
			onChange: checked => {
				if (checked) {
					state.setAnimation(opt.value)
				}
			},
		}, [opt.label]))),
	])

	const menuButton = new BrTooltip({ content: 'Toggle tools menu' }, [
		new BrButton({
			className: Styles.NavToggle,
			variant: [BrButton.Variant.Icon],
			attributes: { 'aria-label': 'Toggle tools menu' },
			events: {
				click: () => {
					state.drawerOpen.set(v => !v)
				},
			},
		}, [new BrIcon(Icons.Menu)]),
	])

	const brand = new BrElement('div', {
		className: Styles.AppBrand,
	}, [
		new BrElement('img', {
			attributes: {
				src: APP_STRING_MANIPULATION.logoUrl,
				alt: `${APP_STRING_MANIPULATION.name} icon`,
			},
		}),
		new BrElement('span', {}, [APP_STRING_MANIPULATION.name]),
	])

	const infoButton = new BrTooltip({ content: 'Info' }, [
		new BrButton({
			variant: [BrButton.Variant.Icon],
			attributes: { 'aria-label': 'App info' },
			events: {
				click: ev => {
					const anchor = ev.currentTarget as HTMLElement
					if (infoMenu.isOpen) {
						infoMenu.hide()
					}
					else {
						void BrMenu.open(infoMenu, { anchor })
					}
				},
			},
		}, [new BrIcon(Icons.Info)]),
	])

	const settingsButton = new BrTooltip({ content: 'Settings' }, [
		new BrButton({
			variant: [BrButton.Variant.Icon],
			attributes: { 'aria-label': 'Settings' },
			events: {
				click: ev => {
					const anchor = ev.currentTarget as HTMLElement
					if (settingsMenu.isOpen) {
						settingsMenu.hide()
					}
					else {
						void BrMenu.open(settingsMenu, { anchor })
					}
				},
			},
		}, [new BrIcon(Icons.Settings)]),
	])

	return new BrToolBar({
		className: Styles.AppBar,
		ariaLabel: 'Application toolbar',
		leading: [menuButton, brand],
		trailing: [infoButton, settingsButton],
	})
}
