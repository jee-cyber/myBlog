import { onMounted, onBeforeUnmount, type Ref } from 'vue'

// Keep the pre-rendered content visible until the animation can actually run.
export function useEntrance(el: Ref<HTMLElement | undefined>) {
  let dispose: (() => void) | undefined
  let removed = false
  onMounted(async () => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    if (motion.matches) return
    const { gsap } = await import('gsap')
    if (removed || !el.value || motion.matches) return
    const obs = new IntersectionObserver(items => {
      for (const { target, isIntersecting } of items) {
        if (!isIntersecting) continue
        obs.unobserve(target)
        if (motion.matches || target.getBoundingClientRect().top < 0) continue
        gsap.from(target.querySelectorAll('.section-title, .preview, .project-links a, .project-image'), {
          y: 22, opacity: 0, duration: .52, stagger: .08, ease: 'power3.out', clearProps: 'transform,opacity',
        })
      }
    })
    el.value.querySelectorAll('section').forEach(s => obs.observe(s))
    dispose = () => obs.disconnect()
  })
  onBeforeUnmount(() => { removed = true; dispose?.() })
}
