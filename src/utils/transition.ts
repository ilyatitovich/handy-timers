let supportsDisplayTransition: boolean | undefined

/** Probe real discrete `display` transition support (Firefox lies via CSS.supports). */
export function canTransitionDisplay(): boolean {
  if (supportsDisplayTransition !== undefined) return supportsDisplayTransition
  if (
    typeof window === 'undefined' ||
    !window.CSS?.supports?.('transition-behavior', 'allow-discrete') ||
    !document.body
  ) {
    return false
  }

  const probe = document.createElement('div')
  probe.style.cssText =
    'transition: display 1s allow-discrete !important; display: block;'
  document.body.appendChild(probe)
  void getComputedStyle(probe).display
  probe.style.display = 'none'
  supportsDisplayTransition = getComputedStyle(probe).display === 'block'
  probe.remove()
  return supportsDisplayTransition
}

export function supportsTopLayerExit(): boolean {
  return Boolean(window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay())
}

export async function waitForAnimations(
  element: Element,
  timeoutMs = 2000
): Promise<void> {
  const animations = element.getAnimations({ subtree: true })
  if (animations.length === 0) return

  await Promise.race([
    Promise.allSettled(animations.map(animation => animation.finished)),
    new Promise<void>(resolve => {
      window.setTimeout(resolve, timeoutMs)
    })
  ])
}

/** Close a dialog with an exit animation, including Safari/Firefox fallback. */
export async function closeTopLayer(
  element: HTMLDialogElement
): Promise<void> {
  if (!supportsTopLayerExit()) {
    element.setAttribute('data-closing', '')
    await waitForAnimations(element)
    if (!element.hasAttribute('data-closing')) return
    element.removeAttribute('data-closing')
  }

  if (element.open) element.close()
}
