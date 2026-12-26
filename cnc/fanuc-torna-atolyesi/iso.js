// ISO 1832 uç ve ISO 5608 kater kodlarını çözer. Bilmediği kodu tahmin etmez, null döner.
(function(g){
const SH={C:[80,'80° eşkenar'],D:[55,'55° eşkenar'],V:[35,'35° eşkenar'],W:[80,'80° üçgenimsi'],S:[90,'kare'],T:[60,'üçgen'],R:[0,'yuvarlak'],K:[55,'55° paralelkenar'],E:[75,'75° eşkenar'],M:[86,'86° eşkenar']};
const CL={N:0,A:3,B:5,C:7,P:11,D:15,E:20,F:25,G:30},TH={'01':1.59,'02':2.38,'03':3.18,T3:3.97,'04':4.76,'05':5.56,'06':6.35,'07':7.94,'09':9.52};
const IC={C:{'06':6.35,'08':7.94,'09':9.525,'12':12.7,'16':15.875,'19':19.05,'25':25.4},D:{'07':6.35,'11':9.525,'15':12.7},V:{'08':4.76,'11':6.35,'16':9.525,'22':12.7},W:{'04':6.35,'06':9.525,'08':12.7,'10':15.875},S:{'07':7.94,'09':9.525,'12':12.7,'15':15.875,'19':19.05,'25':25.4},T:{'06':3.97,'09':5.56,'11':6.35,'16':9.525,'22':12.7,'27':15.875,'33':19.05}};
const K={A:90,B:75,D:45,E:60,F:90,G:90,H:107.5,J:93,K:75,L:95,N:63,Q:107.5,R:75,S:45,T:60,U:93,V:72.5,Y:85},CP={C:'üstten pabuçlu',D:'üstten ve delikten rijit',M:'pim ve pabuçlu',P:'delikten kollu',S:'vidalı'},LN={F:80,H:100,J:110,K:125,L:140,M:150,N:160,P:170,Q:180,R:200,S:250,T:300,U:350,V:400};
const tr=v=>String(+(+v).toFixed(2)).replace('.',',');
const th=(k,s)=>{const e=SH[s]?.[0];if(!e||!K[k])return null;const v=180-K[k]-e-(s==='D'?5:0);return v>=3&&v<90?v:null};
function insert(t){t=String(t||'').toUpperCase().replace(/[^A-Z0-9.,]/g,' ');let m=/\b([CDVWSTRKEM])([NABCPDEFG])([A-Z])([A-Z])\s?(\d{2})\s?(T?\d{1,2})\s?(\d{2})/.exec(t);
 if(m){const thk=TH[m[6].padStart(2,'0')],R=+m[7]/10,ic=IC[m[1]]?.[m[5]];return{k:'insert',shape:m[1],R,ic,thk,cl:CL[m[2]],pos:CL[m[2]]>0,txt:`${SH[m[1]][1]} uç, boşluk açısı ${CL[m[2]]}°${ic?`, iç teğet çap ${tr(ic)}`:''}${thk?`, kalınlık ${tr(thk)}`:''}, R${tr(R)}`}}
 m=/\bMG[MG]N\s?(\d{3})/.exec(t);if(m){const w=+m[1]/100;return{k:'groove',w,txt:`Kanal ucu, ${tr(w)} mm genişlik`}}
 m=/\b(\d{2})(ER|IR|EL|IL|NR|NL)\s?(?:([AG]{1,2})\s?(60|55)|(\d[.,]?\d*)\s?ISO)/.exec(t);if(m){const inn=/[IN]/.test(m[2][0]),pr={A:[.5,1.5],AG:[.5,3],G:[1.75,3]}[m[3]],p=m[5]?+m[5].replace(',','.'):null;return{k:'thread',inn,pmax:p||pr?.[1],txt:`${inn?'İç':'Dış'} diş ucu, ${m[4]||60}°, ${p?tr(p)+' mm adım':pr?`${tr(pr[0])}–${tr(pr[1])} mm adım`:''}`}}
 return null}
function holder(t){t=String(t||'').toUpperCase().replace(/[^A-Z0-9.,]/g,' ');let m=/\b([CDMPS])([CDVWSTRKEM])([A-Z])([NABCPDEFG])([RLN])\s?(\d{2})(\d{2})\s?([A-Z])?\s?(\d{2})?/.exec(t);
 if(m&&K[m[3]]){return{k:'od',shape:m[2],th:th(m[3],m[2]),kr:K[m[3]],h:+m[6],b:+m[7],txt:`${CP[m[1]]} dış kater, yanaşma ${tr(K[m[3]])}°, ${m[5]==='R'?'sağ':m[5]==='L'?'sol':'nötr'}, ${m[6]}x${m[7]} mm sap${LN[m[8]]?`, boy ${LN[m[8]]}`:''}`}}
 m=/\b([ASCE])(\d{2})([A-Z])?\s([CDMPS])([CDVWSTRKEM])([A-Z])([NABCPDEFG])([RLN])/.exec(t);if(m&&K[m[6]]){const D=+m[2];return{k:'bore',shape:m[5],D,th:th(m[6],m[5]),carb:/[CE]/.test(m[1]),txt:`${CP[m[4]]} delik kateri, Ø${D} ${/[CE]/.test(m[1])?'karbür':'çelik'} sap${/[AE]/.test(m[1])?', içten su':''}, yanaşma ${tr(K[m[6]])}°, ${m[8]==='R'?'sağ':'sol'}${LN[m[3]]?`, boy ${LN[m[3]]}`:''}`}}
 m=/\b([CDMPS])([CDVWSTRKEM])([A-Z])([NABCPDEFG])([RLN])\b/.exec(t);if(m&&K[m[3]])return{k:'any',shape:m[2],th:th(m[3],m[2]),txt:`${CP[m[1]]} kater, yanaşma ${tr(K[m[3]])}°, ${m[5]==='R'?'sağ':m[5]==='L'?'sol':'nötr'}`};
 m=/\bMG([EI])[HV]([RL])\s?(\d{2})(\d{2})?\s?(\d(?:[.,]\d)?)?/.exec(t);if(m){const inn=m[1]==='I';return{k:inn?'igr':'groove',w:m[5]?+m[5].replace(',','.'):null,txt:`${inn?'İç':'Dış'} kanal kateri, ${m[2]==='R'?'sağ':'sol'}, ${m[3]}${m[4]?'x'+m[4]:''} mm sap${m[5]?`, ${m[5]} mm uç`:''}`}}
 m=/\bS([EI])([RL])\s?(\d{2})(\d{2})/.exec(t);if(m)return{k:m[1]==='E'?'thr':'thri',txt:`${m[1]==='E'?'Dış':'İç'} diş kateri, ${m[2]==='R'?'sağ':'sol'}, ${m[1]==='E'?m[3]+'x'+m[4]:'Ø'+ +(m[3]+m[4]).slice(0,4)*1} mm`.replace(/, Ø\d+ mm$/,'')};
 return null}
// koddan takım alanları; yalnız kodun kesin söylediği alanlar
function fields(kind,h,i){const H=holder(h),I=insert(i),o={},say=[];if(H)say.push(H.txt);if(I)say.push(I.txt);let warn='';
 if(['odr','odf','bore'].includes(kind)){if(I?.k==='insert'){o.R=I.R;if(H?.shape&&H.shape!==I.shape)warn=`Kater ${H.shape} şekilli uç ister, uç ${I.shape} şeklinde. İkisi birbirine uymuyor.`}if(H?.th&&(kind==='bore'?['bore','any'].includes(H.k):H.k!=='bore'))o.th=H.th;if(kind==='bore'&&H?.D)o.D=H.D}
 if(['groove','igr','part'].includes(kind)){const w=I?.w||H?.w;if(w)o.w=w;if(I?.w&&H?.w&&Math.abs(I.w-H.w)>.01)warn=`Kater ${tr(H.w)} mm, uç ${tr(I.w)} mm. İkisi birbirine uymuyor.`}
 if(['thr','thri'].includes(kind)&&I?.pmax){o.pmax=I.pmax;if(I.inn!==(kind==='thri'))warn='Uç iç/dış yönü bu takım türüne uymuyor.'}
 return{o,txt:say.join('. '),warn}}
g.ISO={insert,holder,fields};
})(globalThis);
