import './style.css'

const list = document.querySelector('ul')!
for (const tool of ['SEO analyzer', 'Keywords', 'Competitors', 'Opportunities']) {
  const item = document.createElement('li')
  item.textContent = tool
  list.append(item)
}
