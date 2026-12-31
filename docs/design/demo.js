// Shows the page's one <template> in every theme and density, and lets the markup
// force a state for the picture with data-demo="hover", "active" or "focus-visible".
const forced = { ':hover': 'hover', ':active': 'active', ':focus-visible': 'focus-visible' }
const extend = (group) => {
  for (let i = group.cssRules.length - 1; i >= 0; i--) {
    const rule = group.cssRules[i]
    if (rule.cssRules?.length && !rule.selectorText) extend(rule)
    if (!rule.selectorText) continue
    let selector = rule.selectorText
    for (const [state, name] of Object.entries(forced)) {
      selector = selector.replaceAll(state, `[data-demo~="${name}"]`)
    }
    if (selector !== rule.selectorText) {
      group.insertRule(`${selector} { ${rule.style.cssText} }`, i + 1)
    }
  }
}
for (const style of document.querySelectorAll('style')) extend(style.sheet)

const template = document.querySelector('template')
for (const pane of document.querySelectorAll('.pane')) {
  const demo = document.createElement('div')
  demo.className = 'demo'
  demo.append(template.content.cloneNode(true))
  pane.append(demo)
}
