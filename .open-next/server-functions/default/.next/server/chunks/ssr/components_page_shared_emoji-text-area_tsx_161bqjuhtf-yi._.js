module.exports=[999255,a=>{"use strict";var b=a.i(187924),c=a.i(572131),d=a.i(183772),e=a.i(92031),f=a.i(536664);let g=function(a){let b=[],c=null;for(let d of a.split("\n")){let a=d.trim();if(!a)continue;if(a.startsWith("#")){let[d,e]=a.slice(1).split("|").map(a=>a.trim());c={id:d,label:e,emojis:[]},b.push(c);continue}let[e,f,...g]=a.split(" ");c&&e&&f&&c.emojis.push({char:e,name:f,keywords:g})}return b}(`# reactions | Reactions
😀 grinning smile happy
😂 joy laugh tears
🤣 rofl laugh funny
😊 blush smile shy
😍 heart-eyes love cute
🤔 thinking hmm question
😮 surprised wow shock
😢 cry sad tear
😭 sob sad cry
😡 angry mad rage
🥱 yawn tired boring
🤯 mind-blown shock wow
👍 thumbs-up ok agree like
👎 thumbs-down dislike no
👏 clap applause bravo
🙏 pray thanks please
👀 eyes look watch
❤️ heart love like
💔 broken-heart sad love
✨ sparkles shine magic new
🎉 party celebrate hooray
🔥 fire hot trending
💯 hundred perfect score
🌟 star-struck shine favorite
# deals | Deals & money
💰 money-bag price deal cash
💸 money-fly discount spent
💲 dollar price usd
🏷️ tag label sale price
🛒 cart buy shop
📦 package shipping box delivery
🧾 receipt invoice bill
💳 card payment credit
🪙 coin cash token
📉 chart-down price-drop cheap
📈 chart-up price-up expensive
🤑 money-face rich deal
🎁 gift freebie present bonus
🎟️ ticket voucher coupon
# status | Status & marks
✅ check done ok verified
❌ cross wrong no reject
⚠️ warning careful alert
❗ exclamation important alert
❓ question help unknown
🔔 bell notify alert watch
🔒 lock private secure
📌 pin important sticky
🚫 prohibited no blocked
🆕 new fresh recent
🏆 trophy winner best
🥇 gold first winner
🚀 rocket launch fast
⏰ alarm time deadline
⏳ hourglass waiting pending
# everyday | Everyday
🐭 mouse stingy mascot
🐹 hamster cute pet
🐱 cat pet meow
🐶 dog pet woof
🍕 pizza food
🍔 burger food
☕ coffee drink break
🍺 beer drink cheers
🎮 game play gaming
📱 phone mobile app
💻 laptop computer work
📷 camera photo picture
🎧 headphones music audio
🌈 rainbow pride color
🌙 moon night dark
☀️ sun day bright`),h=new Map(g.flatMap(a=>a.emojis).map(a=>[a.name,a])),i=/:([a-z0-9][a-z0-9-]*):/g;var j=a.i(497895);function k({query:a,onQueryChange:c,onPick:d}){let h,{locale:i}=(0,e.useLocale)(),l=(0,f.f)(i).emoji,m=(h=a.trim().toLowerCase())?g.map(a=>({...a,emojis:a.emojis.filter(a=>a.name.includes(h)||a.keywords.some(a=>a.includes(h)))})).filter(a=>a.emojis.length>0):g;return(0,b.jsxs)("div",{role:"dialog","aria-label":l.open,className:"absolute bottom-full left-0 z-30 mb-2 w-72 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-3 shadow-[0_18px_45px_rgba(15,23,42,0.12)]",children:[(0,b.jsx)("input",{type:"text",value:a,onChange:a=>c(a.target.value),placeholder:l.search,"aria-label":l.search,className:"mb-2 w-full rounded-[var(--sm-radius-sm)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-2 py-1.5 text-sm text-[var(--sm-text)] outline-none focus:border-[var(--sm-brand-500)]"}),(0,b.jsx)("div",{className:"max-h-56 overflow-y-auto pr-1",children:0===m.length?(0,b.jsx)("p",{className:"py-4 text-center text-xs text-[var(--sm-text-muted)]",children:l.noResults}):m.map(a=>(0,b.jsxs)("div",{className:"mb-2 last:mb-0",children:[(0,b.jsx)("p",{className:"mb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]",children:a.label}),(0,b.jsx)("div",{className:"grid grid-cols-8 gap-0.5",children:a.emojis.map(a=>(0,b.jsx)("button",{type:"button",title:`:${a.name}:`,"aria-label":a.name,onClick:()=>d(a.char),className:(0,j.f)("flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--sm-radius-xs)] text-lg transition hover:bg-[var(--sm-surface-tint)]"),children:(0,b.jsx)("span",{"aria-hidden":"true",children:a.char})},a.name))})]},a.id))})]})}a.s(["f",0,function({value:a,onChange:g,onValueChange:j,onBlur:l,quickPickChars:m,...n}){let{locale:o}=(0,e.useLocale)(),p=(0,f.f)(o).emoji,q=c.useRef(null),r=c.useRef(null),[s,t]=c.useState(!1),[u,v]=c.useState(""),w=a??"";c.useEffect(()=>{if(!s)return;let a=a=>{q.current?.contains(a.target)||t(!1)};return document.addEventListener("mousedown",a),()=>{document.removeEventListener("mousedown",a)}},[s]),c.useEffect(()=>{if(null===r.current)return;let a=q.current?.querySelector("textarea")??null;a&&(a.focus(),a.setSelectionRange(r.current,r.current)),r.current=null},[a]);let x=a=>{j?.(a),j||g?.({target:{value:a},currentTarget:{value:a}})},y=a=>{let b=q.current?.querySelector("textarea")??null,c=b?.selectionStart??w.length,d=b?.selectionEnd??w.length,e=`${w.slice(0,c)}${a}${w.slice(d)}`;r.current=c+a.length,t(!1),v(""),x(e)};return(0,b.jsxs)("div",{ref:q,className:"flex flex-col gap-1.5",children:[(0,b.jsxs)("div",{className:"flex items-start gap-2",children:[(0,b.jsx)(d.f.TextArea,{...n,value:a,onChange:a=>{g?.(a),j?.(a.target.value)},onBlur:a=>{let b=w.includes(":")?w.replace(i,(a,b)=>{let c=h.get(b.trim().toLowerCase())??null;return c?c.char:a}):w;b!==w&&x(b),l?.(a)}}),(0,b.jsxs)("div",{className:"relative",children:[(0,b.jsx)("button",{type:"button","aria-label":p.open,"aria-expanded":s,onClick:()=>t(a=>!a),className:"inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--sm-radius-sm)] border border-[var(--sm-border)] bg-[var(--sm-surface)] text-sm transition hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface-subtle)]",children:(0,b.jsx)("span",{"aria-hidden":"true",children:"😀"})}),s?(0,b.jsx)(k,{query:u,onQueryChange:v,onPick:y}):null]})]}),m&&m.length>0?(0,b.jsx)("div",{className:"flex flex-wrap gap-1",children:m.map(a=>(0,b.jsx)("button",{type:"button",title:a,"aria-label":p.open,onClick:()=>y(a),className:"inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[var(--sm-radius-xs)] border border-transparent text-base transition hover:border-[var(--sm-border)] hover:bg-[var(--sm-surface-subtle)]",children:(0,b.jsx)("span",{"aria-hidden":"true",children:a})},a))}):null]})}],999255)}];

//# sourceMappingURL=components_page_shared_emoji-text-area_tsx_161bqjuhtf-yi._.js.map