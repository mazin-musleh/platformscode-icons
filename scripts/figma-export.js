// Paste in the browser console with DGA's icon file open in Figma, on the ICONS page. Reads only.
// Takes about 3 minutes, then downloads pci-figma.json for scripts/update.py.
(async () => {
  const out = [];
  for (const set of figma.currentPage.findAllWithCriteria({ types: ['COMPONENT_SET'] })) {
    for (const c of set.children) {
      out.push({ name: set.name, look: c.name, id: c.id, group: set.parent.parent.name + ' / ' + set.parent.name, svg: await c.exportAsync({ format: 'SVG_STRING' }) });
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(out)], { type: 'application/json' }));
  a.download = 'pci-figma.json';
  a.click();
  console.log(out.length + ' icons');
})();
