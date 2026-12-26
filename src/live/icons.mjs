const symbols={
 qr:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM6 6h1v1H6zM17 6h1v1h-1zM6 17h1v1H6zM14 14h3v3h4m-7 0v4m4-1h3m0-7v1',
 ball:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M5 5l14 14M5 19 19 5M2 10q10-1 12-8m-4 20q2-9 12-8',
 sound:'M4 9h4l5-5v16l-5-5H4zm12-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
 phone:'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2zm3 17h4M10 5h4',
 people:'M14 21v-1a6 5 0 0 0-12 0v1m6-10a4 4 0 1 0 0-8 4 4 0 1 0 0 8zm8-8a4 4 0 0 1 0 8m6 10v-1a5 5 0 0 0-4-5',
 chat:'M5 4h14q3 0 3 3v9q0 3-3 3H9l-6 3 1-4q-2 0-2-3V7q0-3 3-3zm2 6h10M7 14h5',
 story:'M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15M5 9l4 .6M5 13l4 .6',
 card:'M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2zm-2 5h20M6 15h4m3 0h2',
 bag:'M5 9a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6l1 10q0 2-2 2H6q-2 0-2-2zm3 12v-6q0-2 2-2h4q2 0 2 2v6M10 8h4m-4-5V2h4v1',
 pin:'M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0zm-7 2a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5',
 person:'M3 21a9 7 0 0 1 18 0M12 11a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9',
 sun:'M12 17a5 5 0 1 0 0-10 5 5 0 1 0 0 10M12 2v2M2 12h2m8 8v2m8-10h2M5 5l1 1m12 0 1-1M5 19l1-1m12 0 1 1',
 portal:'M4 19h5V3l11 2v16l-11-2m3-7h1M5 15V5h3',
 plus:'M12 4v16M4 12h16',back:'m14 5-7 7 7 7',x:'m5 5 14 14M19 5 5 19',
 forward:'m9 5 7 7-7 7',view:'M2 12Q12-3 22 12 12 27 2 12zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6',
 ticket:'M3 7h12l6 5-6 5H3v-3a2 2 0 0 0 0-4zm10 2v6',
 share:'M21 3 12 21l-2-7-7-3L21 3ZM10 14 21 3',
 camera:'M4 6h4l2-3h4l2 3h4q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V8q0-2 2-2zm8 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8',
 edit:'m4 15 13-13 5 5L9 20l-6 1zm10-9 5 5M4 15l5 5',
 jump:'m6 9 6-6 6 6M12 3v14M5 21h14',
 gear:'M4 7h4m4 0h8M4 17h8m4 0h4M12 7a2 2 0 1 0-4 0 2 2 0 1 0 4 0m4 10a2 2 0 1 0-4 0 2 2 0 1 0 4 0',
 book:'M6 3h13v18H6a2 2 0 0 1 0-4h13M4 19V5a2 2 0 0 1 2-2m3 5h6'
}
export function icon(n){return '<svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="'+symbols[n]+'"></path></svg>'}
export const esc=v=>String(v??'').replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[s])
export const act=(key,name,cls='',value='',extra='')=>'<button type="button" class="'+cls+'" data-do="'+key+'" data-arg="'+esc(value)+'" '+extra+'>'+name+'</button>'
