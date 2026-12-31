let uid=0;
export function art({k,crop,result,id:photo}) {
 const brand=result[0]?.value.rectanglelabels||'';
 const secondary=result[1]?.value.rectanglelabels;
 const id="br-art"+(++uid);
 const colors=["#202d45","#202d45","#795343","#b39677","#28282b","#7b5043","#b39677","#222a37"];
 const ink=colors[(k+Math.floor(photo/7))%8]||colors[0],txt=k===3||k===6?"#342718":"#f5e3bf";
 const two=k===0;
 const scene=`<g transform="${two?"":"translate(61 2)"}">
 <ellipse cx="233" cy="359" rx="190" ry="15" opacity=".21" filter="url(#${id}blur)"/>
 <path d="M75 132 118 106 427 106 445 319 405 349Z" fill="${ink}"/>
 <path d="M75 132 118 106H427L403 132Z" fill="#141619" opacity=".57"/>
 <path d="M166 135C160 -7 349 -8 343 135" fill="none" stroke="${ink}" stroke-width="17"/>
 <path d="M143 145C140 1 327 1 324 145" fill="none" stroke="${ink}" stroke-width="17"/>
 <path d="M143 145C140 1 327 1 324 145" fill="none" stroke="#dac49e" stroke-width="2.5" stroke-dasharray="3 3"/>
 <path d="M75 132H403L412 353H62Z" fill="${ink}"/>
 <path d="M75 132H403L412 353H62Z" fill="url(#${id}weave)"/>
 <path d="M75 132H403L412 353H62Z" fill="url(#${id}sheen)"/>
 <path d="M74 140H402M65 343H411M73 198H405M68 285H409" fill="none" stroke="#d3bc94" stroke-width="3"/>
 <path d="M132 131H154V191Q143 207 132 191ZM313 131H335V191Q324 207 313 191Z" fill="${ink}" stroke="#c6a674" stroke-width="1.5"/>
 <circle r="4" cx="143" cy="181" fill="#c4a66a"/><circle r="4" cx="324" cy="181" fill="#c4a66a"/>
 <path d="M72 205H405L408 278H68Z" fill="${ink}"/>
 <text x="238" y="261" font-size="57" letter-spacing="5" text-anchor="middle" fill="${txt}" font-family="Georgia,serif" textLength="163" lengthAdjust="spacingAndGlyphs">${brand}</text>
 </g>
 ${two?`<g><ellipse cx="473" cy="365" rx="106" ry="12" opacity=".22" filter="url(#${id}blur)"/>
 <path d="M394 212 426 189H581L556 212Z" fill="#fbf8ef"/><path d="M556 212 581 189V335L556 361Z" fill="#c5b7a3"/>
 <path d="M394 212H556V361H394Z" fill="#ede5d7"/><path d="M432 221C427 122 524 122 518 221" fill="none" stroke="#5b534d" stroke-width="4"/>
 <text x="475" y="301" text-anchor="middle" font-size="34" fill="#383632" font-family="Georgia,serif" letter-spacing="2" textLength="100" lengthAdjust="spacingAndGlyphs">${secondary}</text>
 </g>`:""}`;
 const glasses=`<g transform="rotate(0 300 200)"><ellipse cx="306" cy="302" rx="209" ry="23" opacity=".17" filter="url(#${id}blur)"/><path d="M94 159 420 75M503 153 240 86" stroke="#39302a" stroke-width="19" stroke-linecap="round"/><path d="M89 141Q130 113 267 152L299 161 333 152Q464 113 511 141L506 210Q495 297 403 286Q325 281 319 195Q303 178 280 195Q270 284 189 286Q88 295 89 141Z" fill="#211e1d"/><path d="M112 159Q170 143 253 170Q257 262 181 264Q114 264 112 159ZM488 159Q430 143 347 170Q343 262 419 264Q486 264 488 159Z" fill="url(#${id}glass)"/><text x="146" y="205" font-size="24" fill="#eee2c4" textLength="102" lengthAdjust="spacingAndGlyphs">${brand}</text></g>`;
 const perfume=`<ellipse cx="300" cy="349" rx="119" ry="12" opacity=".26" filter="url(#${id}blur)"/><rect x="229" y="38" width="142" height="55" rx="10" fill="#292529"/><rect x="258" y="93" width="84" height="36" fill="#af8747"/><rect x="191" y="129" width="218" height="217" rx="23" stroke="#fbf7f0" stroke-width="10" fill="#ce9156"/><rect x="206" y="141" width="188" height="188" rx="12" fill="#f3c082"/><rect x="221" y="178" width="158" height="111" fill="#fffcf5"/><text x="300" y="243" text-anchor="middle" font-size="27" font-family="Arial" letter-spacing="2" textLength="134" lengthAdjust="spacingAndGlyphs">${brand}</text>`;
 return `<svg class="picture" role="img" aria-label="${brand} 商品示意图" viewBox="${crop.join(' ')}">
 <defs><linearGradient id="${id}bg" x2=".95" y2=".6"><stop stop-color="#f8f6f2"/><stop offset="1" stop-color="${k===9?"#d6b3a5":k===8?"#b9c9cc":"#cec3b5"}"/></linearGradient>
 <linearGradient id="${id}glass" x2=".1" y2="1"><stop stop-color="#3a3333"/><stop offset="1" stop-color="#8a6e5f"/></linearGradient>
 <linearGradient id="${id}sheen"><stop stop-color="white" stop-opacity=".16"/><stop offset=".18" stop-opacity=".12"/><stop offset=".74" stop-color="white" stop-opacity=".05"/><stop offset="1" stop-opacity=".3"/></linearGradient>
 <filter id="${id}blur" x="-30%" y="-100%" width="160%" height="300%"><feGaussianBlur stdDeviation="9"/></filter>
 <pattern id="${id}weave" width="26" height="20" patternUnits="userSpaceOnUse"><path d="m0 10 13-9 13 9-13 9Zm9 0 4-3 4 3-4 3Z" stroke="#ddc59f" fill="none" stroke-width="1.5" opacity=".74"/></pattern></defs>
 <rect width="600" height="400" fill="url(#${id}bg)"/><path d="M0 308 600 267V400H0Z" fill="#ffffff" opacity=".21"/>
 ${k===8?glasses:k===9?perfume:scene}</svg>`;
}
