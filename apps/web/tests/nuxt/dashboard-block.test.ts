import { describe, expect, it, vi } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import DashboardBlock from '../../app/components/dashboard/DashboardBlock.vue'

describe('dashboard block', () => {
  it('fails on its own, and retry re-runs only the failed read', async () => {
    const failing = vi.fn<() => Promise<string>>().mockRejectedValueOnce(new Error('boom')).mockResolvedValue('recovered')
    const working = vi.fn<() => Promise<string>>().mockResolvedValue('other data')
    const wrapper = await mountSuspended(defineComponent({
      setup: () => () => [['a', failing], ['b', working]].map(([id, read]) => h(
        DashboardBlock,
        { id: id as string, title: id as string, read: read as () => Promise<string> },
        { default: ({ data }: { data: unknown }) => h('p', String(data)) },
      )),
    }))

    await vi.waitFor(() => expect(wrapper.text()).toContain('Try again'))
    expect(wrapper.text()).toContain('other data')
    expect(wrapper.find('[role=status]').exists()).toBe(false)

    await wrapper.findAll('button').find(b => b.text() === 'Try again')!.trigger('click')
    await vi.waitFor(() => expect(wrapper.text()).toContain('recovered'))
    expect(wrapper.text()).not.toContain('Try again')
    expect(failing).toHaveBeenCalledTimes(2)
    expect(working).toHaveBeenCalledTimes(1)
  })
})
