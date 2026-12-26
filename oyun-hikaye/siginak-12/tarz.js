// On tarz. A lamba, B tavan, C dış ışık renkleri; kalanı görüntü ayarı.
export const TARZ=[
{ad:'Sinematik gerçekçi',ne:'Film karesi gibi. Kehribar lamba, soğuk tavan ışığı, havada toz, ıslak zeminde yansıma.',oyun:'Duyguyu ve gerilimi en iyi taşıyan tarz. Tartıştığımız oyuna en yakın olan bu.',yuk:'Orta.',
 A:[1.25,.74,.36],B:[.13,.2,.175],C:[.05,.075,.125],poz:2.5,dol:1.5,sis:.15,dof:1,yans:1.1,par:.08,kon:.3,vin:.7,gren:.03,go:[-.01,.0,.018],z0:[.002,.004,.009],z1:[.012,.022,.045],toz:[[1,1,1,.5],[.10,.13,.2,.8]]},
{ad:'Siyah beyaz film',ne:'1950’lerin savaş sineması. Sert ışık, derin siyah, iri gren. Tek renk telsizin kadranı.',oyun:'Zamansız ve ağırbaşlı. Renk yalnızca telsizde olduğu için göz hep sana, yani sese döner.',yuk:'Orta.',
 A:[1.3,1.3,1.3],B:[.24,.24,.24],C:[.09,.09,.09],poz:2.5,dol:1.7,sb:1,sis:.2,dof:1,yans:1,par:.1,kon:.7,vin:.9,gren:.07,z0:[.003,.003,.003],z1:[.03,.03,.03],toz:[[1,1,1,.5],[.14,.14,.14,.8]]},
{ad:'Minyatür maket',ne:'Müzede camın arkasındaki maket gibi. Aydınlık stüdyo ışığı, canlı renk, sığ netlik.',oyun:'Her eşya kolay seçilir, telefonda en okunaklı olan budur. Gerilimi diğerlerinden azdır.',yuk:'Orta.',
 A:[.6,.4,.2],B:[.42,.42,.38],C:[1.05,1.,.92],poz:1.15,sis:0,tilt:.012,par:.04,kon:.3,doy:1.22,vin:.35,yans:.6,gren:0,z0:[.13,.17,.17],z1:[.42,.5,.5]},
{ad:'Ahşap oyma',ne:'Her şey elle yontulmuş ve üstü ince boyanmış gibi. Keski izleri ve ağaç damarı görünür.',oyun:'Eski bir kukla tiyatrosu hissi verir. Çok özgün, başka oyunda zor bulunur.',yuk:'Orta.',
 mal:1,A:[1.0,.68,.38],B:[.36,.35,.28],C:[.3,.28,.26],poz:1.7,sis:.06,dof:.8,par:.05,kon:.25,vin:.6,gren:.02,z0:[.012,.008,.006],z1:[.06,.043,.032],toz:[[1,1,1,.3],[0,0,0,0]]},
{ad:'Kil animasyon',ne:'Stop-motion filmi gibi: parmak izleri, yumuşak yüzeyler, sıcak renkler.',oyun:'Sevimli göründüğü için kötü haberler daha çok acıtır. Oda Küçülüyor’a en yakın tarz.',yuk:'Orta.',
 mal:2,A:[1.0,.72,.45],B:[.4,.43,.38],C:[.36,.38,.44],poz:1.5,sis:.04,dof:.9,par:.05,kon:.15,doy:1.15,vin:.5,gren:.015,z0:[.02,.035,.05],z1:[.1,.16,.2]},
{ad:'Yağlı boya',ne:'Fırça darbeleriyle kurulmuş canlı bir tablo. Işık Rembrandt resimlerindeki gibi karanlıktan çıkar.',oyun:'Her kare duvara asılacak gibi durur. Küçük ayrıntılar, örneğin defter yazısı, zor okunur.',yuk:'Yüksek. Eski telefonları zorlar.',
 son:1,A:[1.2,.78,.38],B:[.26,.34,.31],C:[.12,.16,.23],poz:2.3,dol:1.2,sis:.09,par:.07,kon:.2,doy:1.15,vin:.7,yans:1,z0:[.01,.016,.026],z1:[.05,.085,.13]},
{ad:'Çizgi roman',ne:'Mürekkep kontur, noktalı gölge, düz ve cesur renkler.',oyun:'Konuşma balonlarıyla çok iyi uyuşur, yüz ifadeleri net okunur. Yalanın yakalandığı anlar panel panel anlatılabilir.',yuk:'Düşük.',
 son:2,A:[1.0,.68,.36],B:[.42,.5,.5],C:[.2,.23,.3],poz:2.3,sis:0,par:.0,kon:.0,vin:0,det:0,z0:[0,0,0],z1:[0,0,0]},
{ad:'Sis ve siluet',ne:'Neredeyse renksiz. Odanın derini sise gömülür, insanlar gölgeye dönüşür. Yalnızca İpek’in kazağı kırmızı.',oyun:'En ürkütücü ve en sade olan. Duyguyu yüz değil duruş anlatır.',yuk:'Düşük.',
 mal:3,A:[.62,.66,.66],B:[.05,.06,.065],C:[.02,.025,.03],isik:.7,poz:1.6,sis:.8,der:.74,derR:[.10,.125,.13],dof:1.1,par:.12,kon:.25,vin:1,gren:.05,z0:[.03,.04,.045],z1:[.2,.24,.25],toz:[[1,1,1,.4],[.2,.22,.23,.8]]},
{ad:'Eski konsol',ne:'1998 model korku oyunu: iri pikseller, az renk, titreyen köşeler.',oyun:'Nostaljik ve huzursuz edici. En hızlı geliştirilen tarz, ama ince duygular kaybolur.',yuk:'Çok düşük.',
 ps:270,son:3,A:[1.2,.76,.38],B:[.22,.3,.26],C:[.07,.09,.13],poz:2.3,dol:1.2,sis:.16,par:.03,kon:.2,doy:1.1,vin:.5,det:0,z0:[.004,.007,.012],z1:[.02,.03,.05]},
{ad:'Fosfor monitör',ne:'Onları yeşil bir güvenlik ekranından izlersin. Tarama çizgileri, parazit, kavisli cam.',oyun:'Oyundaki yerini birebir anlatır: sen masa başındaki sessin. Tüm oyun boyunca göz yorabilir.',yuk:'Düşük.',
 son:4,A:[1,1,1],B:[.55,.55,.55],C:[.22,.22,.22],poz:3,sis:.08,par:.05,kon:.25,vin:.2,det:.3,z0:[0,0,0],z1:[.004,.004,.004]}
];
