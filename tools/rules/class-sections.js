/**
 * Enforces the Angular class structure convention:
 *   - class properties are grouped under `// Injections`, `// Service Properties`,
 *     or `// Private Properties` section comments
 *   - sections appear in that order
 *   - injected fields (`inject(...)`) live in the Injections section
 *   - properties within each section are sorted alphabetically (case-insensitive)
 *
 * Methods are not checked — only class properties.
 */

const SECTION_ORDER = ['Injections', 'Service Properties', 'Private Properties']
const SECTION_HEADER = /^\s*(Injections|Service Properties|Private Properties)\s*$/i

function propertyName(node) {
  if (node.key.type === 'PrivateIdentifier') return `#${node.key.name}`
  if (node.key.type === 'Identifier') return node.key.name
  return null
}

function isInjected(node) {
  return (
    node.value &&
    node.value.type === 'CallExpression' &&
    node.value.callee.type === 'Identifier' &&
    node.value.callee.name === 'inject'
  )
}

module.exports = {
  meta: {
    type: 'layout',
    docs: {
      description:
        'Enforce the Angular class structure convention: sectioned properties, injections in Injections, alphabetical within sections'
    },
    schema: [],
    messages: {
      noSection:
        'Property "{{name}}" is not in a section. Add it under an `// Injections`, `// Service Properties`, or `// Private Properties` comment.',
      wrongSection:
        'Injected property "{{name}}" must be declared under the `// Injections` section.',
      wrongOrder:
        'Sections must appear in this order: Injections, Service Properties, Private Properties.',
      notSorted:
        'Property "{{name}}" is not sorted alphabetically within its section (after "{{previous}}").'
    }
  },
  create(context) {
    const sourceCode = context.sourceCode ?? context.getSourceCode()
    const comments = sourceCode.getAllComments()

    return {
      ClassBody(node) {
        const properties = []
        let section = null

        for (const member of node.body) {
          if (member.type !== 'TSPropertyDefinition' && member.type !== 'PropertyDefinition') continue

          const prevEnd = properties.length ? properties[properties.length - 1].node.range[1] : node.range[0]
          const header = comments.find(
            c => c.range[1] <= member.range[0] && c.range[0] >= prevEnd && SECTION_HEADER.test(c.value)
          )
          if (header) section = header.value.trim()

          properties.push({ node: member, section })
        }

        let lastSectionIdx = -1
        const lastNameBySection = new Map()

        for (const { node: prop, section: propSection } of properties) {
          const name = propertyName(prop)
          if (!name) continue

          if (!propSection) {
            context.report({ node: prop, messageId: 'noSection', data: { name } })
            continue
          }

          const sectionIdx = SECTION_ORDER.findIndex(s => s.toLowerCase() === propSection.toLowerCase())

          if (sectionIdx < lastSectionIdx) {
            context.report({ node: prop, messageId: 'wrongOrder' })
          }
          lastSectionIdx = Math.max(lastSectionIdx, sectionIdx)

          if (isInjected(prop) && sectionIdx !== 0) {
            context.report({ node: prop, messageId: 'wrongSection', data: { name } })
          }

          const lastName = lastNameBySection.get(sectionIdx)
          if (lastName && name.toLowerCase() < lastName.toLowerCase()) {
            context.report({ node: prop, messageId: 'notSorted', data: { name, previous: lastName } })
          }
          lastNameBySection.set(sectionIdx, name)
        }
      }
    }
  }
}
