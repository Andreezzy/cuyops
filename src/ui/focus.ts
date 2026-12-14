/**
 * Ref que enfoca el botón principal al aparecer, sin desplazar la vista. Con `autoFocus`, en
 * pantallas bajas el diálogo se abría ya bajado hasta el botón y escondía su título.
 */
export function focusOnMount(el: HTMLElement | null): void {
  el?.focus({ preventScroll: true })
}
