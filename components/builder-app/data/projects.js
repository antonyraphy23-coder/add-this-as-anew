// ponytail: sample projects; the real list comes from the projects API (newest edit first).
export const PROJECTS = [
  { name: 'This footer section', thumb: 'https://cdn.originkit.dev/components/vector-wordmark-poster.jpg', edited: '20h ago', status: 'Published' },
  { name: 'Single Glass Keyboard', thumb: 'https://cdn.originkit.dev/components/single-glass-keyboard-gallery-poster.jpg', edited: '20h ago', status: 'Published' },
  { name: 'mm', thumb: '', edited: '20h ago', status: 'Draft' },
  { name: 'Glimmer Vale', thumb: 'https://cdn.originkit.dev/components/glimmer-vale-poster.jpg', edited: '20h ago', status: 'Draft' },
  { name: 'Crumb & Co', thumb: 'https://cdn.originkit.dev/components/plush-tile-poster.jpg', edited: '21h ago', status: 'Published' },
  { name: 'Analyse this website', thumb: 'https://cdn.originkit.dev/components/corolla-gleam-poster.jpg', edited: '2d ago', status: 'Draft' },
  { name: 'Foil Balloons', thumb: 'https://cdn.originkit.dev/components/cloud-sky-poster.jpg', edited: '2d ago', status: 'Draft' },
  { name: 'Liquid Glass Carousel', thumb: 'https://cdn.originkit.dev/components/velour-bolster-poster.jpg', edited: '3d ago', status: 'Published' },
  { name: 'Hero section', thumb: 'https://cdn.originkit.dev/components/tornado-gallery-poster.jpg', edited: '4d ago', status: 'Draft' },
];

// A new user is marked with ?new in the address (set by links on the new-user home)
export const isNewUser = () => new URLSearchParams(location.search).has('new');

// Published projects live at <slug>.originkit.site
export const projectSite = p => p.status === 'Published'
  ? p.name.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.originkit.site' : '';
