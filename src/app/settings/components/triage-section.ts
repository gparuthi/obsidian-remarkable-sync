import { Setting, debounce } from 'obsidian'
import type { RemarkableSyncPlugin } from '../../plugin'

export function renderTriageSection(containerEl: HTMLElement, plugin: RemarkableSyncPlugin): void {
    new Setting(containerEl).setName('Handoff').setHeading()

    new Setting(containerEl)
        .setName('Hand off finished pages')
        .setDesc(
            'When a page has had no new writing for the idle threshold below, export its transcript and metadata as a JSON file to the handoff folder, where external tools or agents can pick it up. Requires OCR to be enabled above.'
        )
        .addToggle((toggle) => {
            toggle.setValue(plugin.settings.triageEnabled).onChange(async (value) => {
                await plugin.updateSettings((draft) => {
                    draft.triageEnabled = value
                })
            })
        })

    new Setting(containerEl)
        .setName('Idle threshold (minutes)')
        .setDesc(
            'How long a page must go unchanged (by its cloud-stamped last-modified time) before it is handed off. Default 60.'
        )
        .addText((text) => {
            const save = debounce(
                async (value: string) => {
                    const parsed = parseInt(value, 10)
                    if (!Number.isFinite(parsed) || parsed <= 0) {
                        return
                    }
                    await plugin.updateSettings((draft) => {
                        draft.triageIdleMinutes = parsed
                    })
                },
                500,
                true
            )
            text.setPlaceholder('60')
                .setValue(String(plugin.settings.triageIdleMinutes))
                .onChange(save)
        })

    new Setting(containerEl)
        .setName('Handoff folder')
        .setDesc(
            'Host path each finished page is exported to as a JSON file, for whatever external tool or agent watches it. Default ~/Vaults/personal/triage-queue.'
        )
        .addText((text) => {
            const save = debounce(
                async (value: string) => {
                    const trimmed = value.trim()
                    if (!trimmed) {
                        return
                    }
                    await plugin.updateSettings((draft) => {
                        draft.triageQueueDir = trimmed
                    })
                },
                500,
                true
            )
            text.setValue(plugin.settings.triageQueueDir).onChange(save)
        })

    new Setting(containerEl)
        .setName('Consumer tag (advanced)')
        .setDesc(
            'Opaque numeric tag included in each handoff file for the receiving tool to route on. Implementation detail of the default local handoff consumer — leave at the default unless you know you need to change it.'
        )
        .addText((text) => {
            const save = debounce(
                async (value: string) => {
                    const parsed = parseInt(value, 10)
                    if (!Number.isFinite(parsed)) {
                        return
                    }
                    await plugin.updateSettings((draft) => {
                        draft.triageChatId = parsed
                    })
                },
                500,
                true
            )
            text.setValue(String(plugin.settings.triageChatId)).onChange(save)
        })
}
