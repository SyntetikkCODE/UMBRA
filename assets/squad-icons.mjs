// Original squad pictograms. Stored IDs are retained for existing squads and templates.
const svg=(name,body)=>`<svg class="icon squad-icon squad-icon-${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
export const squadIcons={
 shield:svg('fob','<path d="M3 21V9h4v3h3V9h4v3h3V9h4v12H3Z"/><path d="M10 21v-5h4v5M5 9V3h5l-1 2 1 2H5"/>'),
 squad:svg('tank','<rect x="3" y="14" width="18" height="7" rx="3.5"/><path d="m5 14 2-4h10l2 4M10 10V6h6v4M16 7h6"/><circle cx="7" cy="17.5" r=".75"/><circle cx="12" cy="17.5" r=".75"/><circle cx="17" cy="17.5" r=".75"/>'),
 box:svg('pilot','<path d="m3 12 7-3V4a2 2 0 0 1 4 0v5l7 3v3l-7-2v5l3 2v2l-5-1-5 1v-2l3-2v-5l-7 2v-3Z"/>'),
 deputy:svg('deputy','<path d="m6 11 6-5 6 5M6 17l6-5 6 5"/>')
};
