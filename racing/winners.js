import {connections} from './broadcast.js?v=9150'
import {silk,esc,odds} from './ui.js?v=9140'
import {cardOf} from './engine.js?v=991'
export function winnerCard(g){
 const {winner,rows}=connections(g,cardOf)
 const line=r=>`<div class="person"><div><small>${r.key==='trainer'?'Trainer':'Jockey'}</small><b>${esc(r.name||'Unavailable')}</b></div>${[r.starts,r.wins,r.placed].map(x=>`<strong>${r.name?x:'–'}</strong>`).join('')}</div>`
 return `<aside class="connections915"><header>Winning connections <span>Race ${g.last.n}</span></header>
 <div class="victor">${silk(winner)}<div><small>No. ${winner.number} &nbsp; / &nbsp; ${odds(winner.odds)}</small><b>${esc(winner.name)}</b></div></div>
 <div class="headings"><span>This meeting</span><span>Starts</span><span>Wins</span><span>Top 3</span></div>
 ${rows.map(line).join('')}</aside>`
}
