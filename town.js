// Northern Megacity Campaign v6: Closed-loop Bank & Credit simulation, Eco City Farms,
// Modernizing Highway network, AI Center with drones & auto-scaling, and SpaceX Spaceport & Satellites.
// Every single coin is conserved: earned === wallet + tills + couriers + bank.vault + bank.loaned + builtSpent.
import { newGame, world, distance, rng, cashStand, cashAccess, deliveryArea } from './model.js?v=d75559dbdc87';

export const TOWN_KEY='north-market-town-v4';
export const MODE_KEY='north-market-campaign';
export const ZONE=.78;
export const TOWN_GOODS=['wood','meat','gold','plank','feast','tools','greens'];
export const GOOD_LABELS={
 wood:'брёвна',meat:'мясо',gold:'слитки',
 plank:'мебель',feast:'провиант',tools:'утварь',greens:'эко-зелень'
};
export const STALL_X=[-2.6,1.6,5.8,-6.8,10.0,14.2,-11.0];
const STALL_SITE=['','smoke','mine','carpentry','provisions','foundry','cityfarm'];

export const atSite=(a,b,r=ZONE)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y))<=r;
const near=(p,q,r=ZONE)=>Math.abs(p.x-q.x)<=r && Math.abs(p.y-q.y)<=r && distance(p,q)<=r;
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const point=(x,y)=>({x,y});
const prop=(id,name,x,y,prices,needs,benefit)=>({id,name,x,y,prices,needs,benefit});

export const townBag=p=>TOWN_GOODS.reduce((n,k)=>n+(p[k]||0),0);

export const REGIONS=[
 ['Снежная поляна',10,10],
 ['Кедровая роща',14,13],
 ['Золотой ключ',18,17],
 ['Банковский посад',21,21],
 ['Тёплая слобода',24,25],
 ['Морозный берег',27,29],
 ['Зелёные купола',31,34],
 ['Индустриальный кряж',34,38],
 ['Скоростной тракт',38,42],
 ['Финансовый квартал',41,46],
 ['Квартал ИИ',45,51],
 ['Морской терминал',48,55],
 ['Энерго-кольцо',52,60],
 ['Космический берег',56,65],
 ['Орбитальный центр',59,69],
 ['Северный Космоград',62,74]
];

export const EPOCHS=[
 {maxLand:1,title:'Эпоха I · Северное зимовье',goal:'Освоить поляну, перейти мост в тайгу и укрепить первые рубежи'},
 {maxLand:3,title:'Эпоха II · Банк и ремёсла',goal:'Открыть Северный Банк, курьеров инкассации, кредиты жителям и магистрали'},
 {maxLand:6,title:'Эпоха III · Эко-Сити и Сити-фермы',goal:'Согреть кварталы, запустить зелёные био-купола Сити-ферм и улучшить рейтинг кредитов'},
 {maxLand:9,title:'Эпоха IV · Финансовый мегаполис',goal:'Построить скоростные шоссе, биржу и морской порт для крупных судов'},
 {maxLand:12,title:'Эпоха V · Эра ИИ и Автоматизации',goal:'Запустить Центр ИИ, дронов доставки и самомасштабирование городских кварталов'},
 {maxLand:15,title:'Эпоха VI · Космоград и Спутники',goal:'Построить Космодром SpaceX, выводить спутники интернета и покорить Арктику'}
];

export const SITES=[
 prop('home','Дом',-7.15,-3.45,[6,54,160,410,920,1950,4000,7800,14600,26500,47000,82000],{},'От избы до современного эко-комплекса: жильё, рюкзак и кредитный рейтинг'),
 prop('mill','Лесопилка',-7.15,-7.8,[12,64,185,430,940,1980,3900,7400,13800,25000],{home:1},'Брёвна дороже, выше выход древесины и автоматизация распила'),
 prop('land','Граница города',2.55,-4.2,[32,105,300,760,1680,3400,6500,11800,20500,34500,57000,92000,145000,225000,340000],{mill:1},'Новый район, магистрали, современные кластеры и территория мегаполиса'),
 prop('workshop','Мастерская',7.1,-4.2,[22,85,215,490,1150,2400,4650,8800,16200],{mill:1},'Квалификация кадров: ускоряет добычу, шаг героя и повышает рейтинг заёмщиков'),
 prop('lodge','Дом лесорубов',-11.7,-3.45,[28,104,305,780,1650,3400,6800,13200],{land:1},'Бригады лесорубов и харвестеры заготавливают древесину за рекой'),
 prop('depot','Станция саней',-11.7,-7.85,[46,150,375,880,1820,3700,7200,13600,25000],{lodge:1},'От санных упряжек до электрофургонов: развозят товары по всем маркетам'),
 prop('smoke','Коптильня',7.1,-8.5,[42,120,325,770,1660,3350,6400,12000],{land:1},'Мясной маркет, переработка дичи и снабжение жителей белком'),
 prop('wall','Крепостная стена',-3.25,-8.45,[30,92,215,490,1220,2480,4850,9100,16800,30500],{land:1},'От частокола до умного периметра: укрепляет все рубежи города'),
 prop('bank','Северный Банк',-3.8,-13.4,[140,340,780,1750,3700,7600,15200,29500,56000,104000],{land:2,home:2},'Хранит весь капитал без потерь, шлёт курьеров, выдаёт кредиты жителям под %'),
 prop('mine','Золотой прииск',12.2,-8.5,[94,230,520,1180,2480,4900,9300,17400,32000],{land:2},'Золотой маркет, слитки для резерва Банка, электроники и ракет'),
 prop('warehouse','Логистический склад',12.2,-4.2,[108,250,630,1380,2900,6000,11600,21800,39500],{land:2},'Высотные терминалы хранения сырья, эко-продуктов и полок супермаркетов'),
 prop('gear','Оружейная кузня',3.6,-13.4,[105,235,540,1260,2780,5850,11200,21000],{land:2},'Оснащение защиты периметра для быстрого отпора стаям и вожакам'),
 prop('market','Гостиный двор',12.2,-13.4,[154,345,780,1840,3800,7600,14600,27400,50000],{land:2,mine:1},'Модернизирует лавки в супермаркеты, ускоряет кассы и растит заказы'),
 prop('treasury','Служба инкассации',7.8,-13.4,[195,440,980,2260,4650,9100,17400,32500],{land:3,bank:1},'До 4 быстрых курьеров непрерывно собирают выручку из касс прямо в Банк'),
 prop('highway','Дорожная сеть',-16.2,-6.4,[220,510,1140,2480,5200,10400,20200,38000,70000],{land:3,depot:1},'Строит каменные проспекты и умные шоссе с разметкой: ускоряет весь трафик'),
 prop('watch','Дозорная башня',-8.2,-15.4,[215,480,1060,2280,4850,9500,18000,33500],{land:3,wall:1},'Автоматическая защита северного периметра без участия героя'),
 prop('camp','Дальний леспромхоз',-16.6,-11.8,[320,760,1620,3700,7700,15200,29000],{land:3,lodge:2},'Вторая лесная бригада поставляет крупные партии древесины'),
 prop('carpentry','Столярная фабрика',-13.4,-16.8,[350,810,1750,3800,7900,15600,29500,54000],{land:3,mill:2},'4-й маркет! Выпускает современную мебель и модули для жилья'),
 prop('tavern','Гастро-квартал',-3.8,-19.8,[490,1120,2420,5100,10600,20800,39000,72000],{land:4,home:3},'Кафе и пекарни: питание жителей разгоняет КПД бригад и возврат кредитов'),
 prop('hearth','Энерго-теплосеть',3.8,-19.8,[460,1060,2300,4900,10100,19600,37000,68000],{land:4,lodge:2},'От жаровен до чистой геотермальной сети: греет мегаполис в любой буран'),
 prop('herd','Олений агропарк',17.4,-15.4,[610,1380,2900,6100,12600,24500,46000],{land:5,smoke:2},'Стабильные поставки фермерского сырья в коптильни и гастро-квартал'),
 prop('provisions','Пищевой комбинат',18.2,-21.2,[740,1640,3480,7250,14700,28500,52500,95000],{land:5,smoke:2},'5-й маркет! Деликатесы и рационы укрепляют здоровье и рейтинг города'),
 prop('outpost','Восточный редут',22.0,-14.8,[690,1550,3300,6900,14200,27400,51000],{land:5,wall:2},'Автономная оборона восточных ворот и торговых магистралей'),
 prop('cityfarm','Эко Сити-Ферма',-18.4,-21.2,[920,2050,4350,9100,18500,36000,67000,122000,215000],{land:6,tavern:1},'7-й маркет! Стеклянные био-купола круглый год дают эко-зелень и рейтинг AAA'),
 prop('mint','Финансовый двор',11.8,-25.4,[1100,2350,4900,10200,20600,39800,74000],{land:7,mine:2,bank:2},'Повышает курс золота и процентную доходность кредитов Северного Банка'),
 prop('foundry','Завод приборов',20.6,-26.8,[1320,2820,5950,12300,24800,47500,88000,160000],{land:7,mine:2,carpentry:1},'6-й маркет! Точные инструменты, техника для цехов и узлы для ракет'),
 prop('pass','Скоростной туннель',-21.5,-26.5,[1850,3980,8400,17500,34500,66000],{land:8,highway:2},'Связывает дальние районы: максимальная скорость фургонов и курьеров Банка'),
 prop('exchange','Фондовая биржа',-11.5,-31.0,[2950,6300,13200,27000,52500,98000,180000],{land:9,market:3,bank:3},'Крупные оптовые контракты, инвестиционный бум и рост банковских дивидендов'),
 prop('port','Морской терминал',31.5,-34.5,[4600,9800,20500,41500,80000,150000],{land:9,market:3},'Восточная гавань принимает океанские суда с валютными контрактами'),
 prop('aicenter','Центр ИИ',-14.5,-36.5,[6800,14500,30000,60000,115000,215000,390000,690000],{land:10,bank:3,highway:2},'ИИ-дроны доставки, нейро-скоринг кредитов и авто-масштабирование города!'),
 prop('beacon','Энерго-маяк',-8.5,-52.5,[11000,22500,45000,88000,165000,300000],{land:12,home:6},'Освещает мегаполис, поднимает стоимость всех товаров и ведёт корабли'),
 prop('spaceport','Космодром SpaceX',25.5,-48.5,[18500,38000,76000,148000,280000,510000,900000,1550000],{land:13,aicenter:1,foundry:1},'Запускает многоразовые ракеты с посадкой ступени и выводит спутники на орбиту!'),
 prop('satcom','Спутниковый центр',-21.5,-48.5,[24000,49000,98000,190000,355000,640000,1120000],{land:14,spaceport:1},'Раздаёт спутниковый интернет: онлайн-продажи в Банк, метеоконтроль и рейтинг AAA'),
 prop('voyage','Арктическая миссия',8.5,-52.5,[28000],{land:15,beacon:1},'Дальние научно-торговые экспедиции привозят редкие ресурсы и гранты в Банк')
];

const specs=Object.fromEntries(SITES.map(s=>[s.id,s]));
export const levelOf=(w,id)=>w.sites[id]?.tier||0;
export const landOf=w=>levelOf(w,'land');
export const region=w=>REGIONS[clamp(landOf(w),0,REGIONS.length-1)];
const accessOf=s=>point(s.x,s.y+1.91);

const byType={wood:'mill',meat:'smoke',gold:'mine',plank:'carpentry',feast:'provisions',tools:'foundry',greens:'cityfarm'};
const sideOffset={wood:2.02,meat:-2.02,gold:-2.02,plank:2.02,feast:-2.02,tools:-2.02,greens:2.02};
export const sourceOf=type=>{const s=specs[byType[type]];return point(s.x+sideOffset[type],s.y+.4)};

export const stallOpen=(w,i)=>i===0||i>0&&i<STALL_SITE.length&&levelOf(w,STALL_SITE[i])>0;
export const openStallCount=w=>{let n=0;for(let i=0;i<TOWN_GOODS.length;i++)if(stallOpen(w,i))n++;return n};

// Modernity index (0..3): 0 = Timber settlement, 1 = Stone merchant town, 2 = Modern Eco-City, 3 = AI Space Megacity
export function modernityOf(w){
 const score=landOf(w)+levelOf(w,'highway')*1.2+levelOf(w,'cityfarm')*1.4+levelOf(w,'aicenter')*2+levelOf(w,'spaceport')*2.5;
 return score>=22?3:score>=11?2:score>=4?1:0;
}

export const bankBalance=w=>(w.bank?.vault||0)+(w.bank?.loaned||0);
export const carriedCoins=w=>(w.auto?.collector?.load||0)+(w.auto?.collector2?.load||0)+(w.auto?.collector3?.load||0)+(w.auto?.collector4?.load||0);
export function availableFunds(g){
 const w=world(g);
 return g.money+bankBalance(w);
}
export function spendFunds(g,amount,preferBank=false){
 const w=world(g),bk=w.bank;
 let left=amount;
 const takeBank=()=>{
  if(left>0&&bk?.vault>0){const n=Math.min(bk.vault,left);bk.vault-=n;left-=n;}
  if(left>0&&bk?.loaned>0){const n=Math.min(bk.loaned,left);bk.loaned-=n;bk.overdue=Math.min(bk.overdue||0,bk.loaned);left-=n;}
 };
 const takeWallet=()=>{
  if(left>0&&g.money>0){const n=Math.min(g.money,left);g.money-=n;left-=n;}
 };
 if(preferBank){takeBank();takeWallet();}
 else{takeWallet();takeBank();}
 const actual=amount-left;
 g.accounts.spent+=actual;w.stats.invested+=actual;
 return actual;
}

export function gateOf(w,front='north'){
 const [,side,depth]=region(w);
 return front==='east'&&landOf(w)>=5?point(side-.9,-17.6):point(0,-depth+.9);
}
export function guardPoint(w,front=w.raid?.front||'north'){
 if(front==='east'&&landOf(w)>=5){
  const g=gateOf(w,'east');return point(g.x-.96,g.y);
 }
 const g=gateOf(w,'north');return point(0,g.y+.96);
}

export const populationOf=w=>{
 if(!w.firstLog&&!levelOf(w,'home'))return 1;
 const branches=w.autoscale?.branches||0;
 const base=1+levelOf(w,'home')*5+levelOf(w,'tavern')*3+levelOf(w,'cityfarm')*6+levelOf(w,'hearth')*2+landOf(w)*3+branches*2;
 const jobs=SITES.reduce((n,s)=>n+(s.id!=='land'&&levelOf(w,s.id)>0?2+Math.floor(levelOf(w,s.id)/3):0),0);
 return base+jobs;
};

// Transparent 4-pillar Credit Rating engine (Nutrition, Housing, Workforce/AI, Roads/Satellites).
export function creditProfile(w){
 const b=w.auto?.buffer||{};
 const nutrition=Math.min(28,
  levelOf(w,'smoke')*1.4+levelOf(w,'tavern')*2.3+levelOf(w,'provisions')*2.2+levelOf(w,'cityfarm')*3.6+
  ((b.greens||0)>0?3.5:0)+((b.feast||0)+(b.meat||0)>0?2:0));
 const housing=Math.min(26,
  levelOf(w,'home')*2.1+levelOf(w,'hearth')*2.0+levelOf(w,'carpentry')*1.5+(w.wellbeing?.warmth||.5)*4);
 const workforce=Math.min(24,
  levelOf(w,'workshop')*1.8+levelOf(w,'foundry')*2.0+levelOf(w,'aicenter')*3.8);
 const sats=w.space?.satellites||0;
 const infra=Math.min(22,
  levelOf(w,'highway')*2.0+levelOf(w,'pass')*1.6+levelOf(w,'exchange')*1.6+levelOf(w,'satcom')*2.4+Math.min(8,sats*1.2));
 const score=Math.round(clamp(31+nutrition+housing+workforce+infra,34,99));
 const grade=score>=90?'AAA':score>=80?'AA':score>=68?'A':score>=55?'BBB':'BB';
 const repayRate=clamp(.58+score*.0041,.68,.995);
 const yieldRate=.045+score*.0011+levelOf(w,'bank')*.006+levelOf(w,'mint')*.005+levelOf(w,'aicenter')*.008+Math.min(.04,sats*.004);
 return {
  score,grade,repayRate,yieldRate,
  nutrition:Math.round(nutrition/28*100),
  housing:Math.round(housing/26*100),
  workforce:Math.round(workforce/24*100),
  infra:Math.round(infra/22*100)
 };
}

export function internetCoverage(w){
 const sats=w.space?.satellites||0,hub=levelOf(w,'satcom'),ai=levelOf(w,'aicenter');
 if(!sats&&!hub)return 0;
 return Math.min(100,Math.round(sats*14+hub*11+ai*3));
}

export function productivityOf(w){
 const wb=w.wellbeing||{warmth:.5,morale:.5,bonus:0};
 const comfort=levelOf(w,'home')*.032+levelOf(w,'carpentry')*.035;
 const tools=levelOf(w,'workshop')*.035+levelOf(w,'foundry')*.055;
 const tavern=levelOf(w,'tavern')*(.045+.055*(wb.morale??.5));
 const eco=levelOf(w,'cityfarm')*.075;
 const hearth=levelOf(w,'hearth')*(.04+.045*(wb.warmth??.5));
 const ai=levelOf(w,'aicenter')*.12;
 const net=internetCoverage(w)*.0035;
 const pay=(wb.bonus||0)*.22;
 let mult=1+comfort+tools+tavern+eco+hearth+ai+net+pay;
 if(w.weather?.active&&(wb.warmth??0)<.42&&internetCoverage(w)<50){
  const shield=Math.min(1,levelOf(w,'hearth')*.3+(wb.warmth||0)+internetCoverage(w)*.01);
  mult*=1-.22*(1-shield);
 }
 return clamp(mult,.78,4.25);
}

export function epochOf(w){
 const area=landOf(w);
 const ep=EPOCHS.find(e=>area<=e.maxLand)||EPOCHS.at(-1);
 const totalTiers=SITES.filter(s=>s.id!=='voyage').reduce((n,s)=>n+s.prices.length,0);
 const doneTiers=SITES.filter(s=>s.id!=='voyage').reduce((n,s)=>n+levelOf(w,s.id),0);
 return {...ep,index:EPOCHS.indexOf(ep)+1,total:EPOCHS.length,progress:Math.round(100*doneTiers/totalTiers),doneTiers,totalTiers};
}

export const storageOf=w=>16+12*levelOf(w,'warehouse')+3*levelOf(w,'home')+6*levelOf(w,'exchange')+8*levelOf(w,'aicenter');
export const tillLimit=w=>levelOf(w,'bank')>0?9999999:70+30*levelOf(w,'home')+48*levelOf(w,'treasury')+40*levelOf(w,'mint')+55*levelOf(w,'exchange');
export const shelfOf=w=>26+14*levelOf(w,'warehouse')+8*levelOf(w,'market')+8*levelOf(w,'port')+10*levelOf(w,'aicenter');
export const townCapacity=w=>12+4*levelOf(w,'home')+3*levelOf(w,'warehouse')+2*levelOf(w,'highway')+2*levelOf(w,'pass');

export function basePriceOf(w,type){
 const beacon=levelOf(w,'beacon'),netBonus=Math.floor(internetCoverage(w)/34);
 const warm=w.weather?.active&&(w.wellbeing?.warmth||0)>=.55&&levelOf(w,'hearth')>0?1:0;
 const core=type==='wood'?2+Math.ceil(levelOf(w,'mill')/2):
  type==='meat'?3+Math.floor(levelOf(w,'smoke')/2):
  type==='gold'?5+Math.floor(levelOf(w,'mine')/2)+2*levelOf(w,'mint'):
  type==='plank'?10+2*levelOf(w,'carpentry')+Math.floor(levelOf(w,'mill')/3):
  type==='feast'?14+2*levelOf(w,'provisions')+Math.floor(levelOf(w,'tavern')/2):
  type==='greens'?18+3*levelOf(w,'cityfarm')+Math.floor(levelOf(w,'tavern')/2):
  22+3*levelOf(w,'foundry')+levelOf(w,'mint');
 return core+beacon+netBonus+warm;
}
export function priceOf(w,type){
 let p=basePriceOf(w,type);
 if(w.demand?.hotType===type&&w.demand.hotLeft>0){
  p=Math.round(p*(1.35+.05*levelOf(w,'exchange')+.03*levelOf(w,'aicenter')));
 }
 return p;
}

export const speedOf=w=>{
 const chill=w.weather?.active&&levelOf(w,'hearth')===0&&internetCoverage(w)<40?.9:1;
 return (4.32+.20*levelOf(w,'workshop')+.32*levelOf(w,'highway')+.34*levelOf(w,'pass'))*chill;
};
const harvestFor=(level,foundry=0)=>.235/(1+level*.17+foundry*.06);
export const harvestInterval=w=>harvestFor(levelOf(w,'workshop'),levelOf(w,'foundry'));

export const queueOf=(w,i)=>{
 if(!stallOpen(w,i)||!w.firstLog)return 0;
 const hot=w.demand?.hotType===TOWN_GOODS[i]&&w.demand.hotLeft>0?2:0;
 const creditBoost=w.bank?.loaned>0?Math.min(3,1+Math.floor(Math.log10(10+w.bank.loaned)*.7)):0;
 const happy=Math.floor((productivityOf(w)-1)*1.8);
 return Math.min(11,1+Math.min(3,Math.floor(w.stalls[i].served/3))+Math.floor(levelOf(w,'home')*.55)+levelOf(w,'market')+hot+creditBoost+happy);
};

export const haulerCount=w=>{
 const d=levelOf(w,'depot');
 return !d?0:1+(d>=3||levelOf(w,'highway')>=2||levelOf(w,'pass')>=1?1:0)+(d>=6||levelOf(w,'exchange')>=1?1:0);
};
export const cutterCount=w=>{
 const l=levelOf(w,'lodge');
 return !l?0:1+(l>=4||levelOf(w,'camp')>=1?1:0);
};
export const collectorCount=w=>{
 const b=levelOf(w,'bank'),t=levelOf(w,'treasury');
 if(!b&&!t)return 0;
 return 1+(t>=1&&b>=1||t>=3?1:0)+(b>=4||t>=5||levelOf(w,'exchange')>=2?1:0)+(b>=7||levelOf(w,'aicenter')>=2?1:0);
};
export const droneCount=w=>{
 const ai=levelOf(w,'aicenter');
 return !ai?0:Math.min(6,1+Math.floor(ai*.8)+(levelOf(w,'satcom')>0?1:0));
};

const upgrades=[
 'home','mill','workshop','lodge','depot','smoke','wall','bank','mine','warehouse','gear','market',
 'treasury','highway','watch','camp','carpentry','tavern','hearth','herd','provisions','outpost',
 'cityfarm','mint','foundry','pass','exchange','port','aicenter','beacon','spaceport','satcom'
];
const roads=[
 {},
 {home:2,smoke:1,wall:1},
 {home:2,bank:1,mine:1},
 {home:3,highway:1,carpentry:1},
 {home:4,tavern:1,hearth:1},
 {home:4,provisions:1,outpost:1},
 {home:5,cityfarm:1},
 {home:5,foundry:1,mint:1},
 {home:6,pass:1,highway:2},
 {home:6,exchange:1,port:1},
 {home:7,aicenter:1},
 {home:7,port:2,aicenter:2},
 {home:8,beacon:1},
 {home:8,spaceport:1},
 {home:9,satcom:1},
];

function smokePeriod(t,herd,eff=1){return 9.0/((1+.38*Math.max(0,t-1)+herd*.85)*eff)}
function minePeriod(t,eff=1){return 5.2/((1+.6*Math.max(0,t-1))*eff)}
function craftPeriod(base,t,eff=1){return base/((1+.46*Math.max(0,t-1))*eff)}

const voyageSpeed=n=>.62*n/(n+7);
const voyageCost=n=>Math.round(280*Math.pow(1.25,Math.min(n,18)))*100+Math.max(0,n-18)*55000;
export const voyageBounty=n=>Math.round(voyageCost(n)*.45);

function expectedSpend(s,n){
 if(s.id!=='voyage')return s.prices.slice(0,n).reduce((a,b)=>a+b,0);
 let sum=0;
 for(let i=0;i<n;i++)sum+=voyageCost(i);
 return sum;
}

const yieldText=(w,s,n)=>{
 const eff=productivityOf(w);
 switch(s.id){
 case 'home':return (n>=7?'Современный эко-квартал · ':n>=4?'Каменный дом · ':'')+'Рюкзак '+(townCapacity(w)+4)+' ед., +5 жителей и выше рейтинг кредитов';
 case 'mill':return n%2?'Цена бревна вырастет до '+(basePriceOf(w,'wood')+1):'Больше брёвен с каждой ели';
 case 'land':return REGIONS[n]?.[0]+' · территория +'+Math.round(100*(REGIONS[n][1]*(REGIONS[n][2]+2.23)/(region(w)[1]*(region(w)[2]+2.23))-1))+'%';
 case 'wall':return 'Прочность рубежей '+(100+55*n)+' и защита периметра';
 case 'bank':return n===1?'Хранит капитал без потерь, курьеры из касс и кредиты людям под %':'Кредитный портфель шире, ставка Банка выше, дистанционные инвестиции';
 case 'lodge':return n===1?s.benefit:n===4&&!levelOf(w,'camp')?'2-й лесоруб выходит в тайгу':'Быстрее заготовка древесины';
 case 'depot':return (n>=6?'Электрофургоны · ':'')+'Доставка до '+(6+4*n)+' ед. за рейс';
 case 'highway':return (n>=4?'Умные асфальтовые шоссе с разметкой · ':'Мощёные проспекты · ')+'Скорость трафика и рейтинг Банка выше';
 case 'gear':return 'Сила героя '+(2+2*n)+' · шире радиус защиты';
 case 'warehouse':return 'Ёмкость складов '+(storageOf(w)+12)+' ед. и полок +14';
 case 'smoke':return n===1?s.benefit:'Быстрее выпуск дичи и выше сытость';
 case 'mine':return n===1?s.benefit:'Выплавка до '+Math.ceil(60/minePeriod(n,eff))+' слитков/мин';
 case 'workshop':return 'Оснастка +'+(n*17)+'% · выше квалификация и рейтинг кредитов';
 case 'market':return n===1?'Ускоряет кассы и модернизирует торговые ряды':(n>=5?'Супермаркеты · ':'')+'Полки '+(shelfOf(w)+8)+' ед. и быстрее очереди';
 case 'treasury':return 'До '+Math.min(4,1+Math.ceil(n/2))+' курьеров возят всю выручку из касс в Северный Банк';
 case 'watch':return 'Северный периметр защищён автоматически · сила '+(2+n*2);
 case 'camp':return n===1?'2-я бригада везёт лес из дальней тайги':'Поставки по '+(4+n)+' брёвен за смену';
 case 'carpentry':return n===1?'4-й маркет! Выпуск мебели и жилых модулей':'Мебель дороже ('+(basePriceOf(w,'plank')+2)+') и комфорт жилья выше';
 case 'tavern':return n===1?'Питание жителей разгоняет КПД и возврат кредитов Банку':'Сытость, приток горожан и высокий рейтинг выплат';
 case 'hearth':return n===1?'Теплосеть защищает город от буранов и греет улицы':'Чистая энергия для домов, Сити-ферм и КПД';
 case 'herd':return 'Фермерские поставки в пищевой сектор каждые '+smokePeriod(Math.max(1,levelOf(w,'smoke')),n,eff).toFixed(1).replace('.',',')+' с';
 case 'provisions':return n===1?'5-й маркет! Северные деликатесы и рационы':'Провиант дороже ('+(basePriceOf(w,'feast')+2)+') и крепче здоровье людей';
 case 'outpost':return n===1?'Охраняет восточный рубеж и магистрали от стай':'Авто-оборона востока · сила '+(3+n*2);
 case 'cityfarm':return n===1?'7-й эко-маркет! Круглогодичная зелень в био-куполах и рост рейтинга до AAA':'Больше био-урожая ('+(basePriceOf(w,'greens')+3)+'), здоровье жителей и КПД';
 case 'mint':return 'Золото +2 к цене · выше процентный доход Банка';
 case 'foundry':return n===1?'6-й маркет! Приборы, техника и компоненты ракет':'Утварь дороже ('+(basePriceOf(w,'tools')+3)+') и быстрее подготовка ракет';
 case 'pass':return 'Скоростной туннель ускоряет все курьерские маршруты';
 case 'exchange':return n===1?'Крупные контракты, ажиотаж спроса и рост бизнеса жителей':'Выше премии сделок и скорость авто-масштабирования';
 case 'port':return n===1?'Океанские корабли в восточной гавани с валютными заказами':'Больше партий за сделку · бонус порта '+(n*14)+'%';
 case 'aicenter':return n===1?'Летающие ИИ-дроны, нейро-скоринг Банка и авто-масштабирование города!':'Дронов до '+Math.min(6,1+Math.floor(n*.8))+' · все процессы +12% быстрее';
 case 'beacon':return n===1?s.benefit:'Энерго-маяк: +1 к базовой цене всех 7 товаров';
 case 'spaceport':return n===1?'Космодром SpaceX! Пуски многоразовых ракет, посадка ступени и вывод спутников':'Быстрее сборка ракет и крупнее космические контракты в Банк';
 case 'satcom':return n===1?'Спутниковый интернет: безнал сразу в Банк, метеоконтроль и рейтинг AAA':'Шире канал орбитальной связи, онлайн-продажи и точность защиты';
 case 'voyage':return 'Миссия №'+n+' · грант +'+voyageBounty(n-1)+' в Банк и рост торговли +'+(100*voyageSpeed(n)).toFixed(1).replace('.',',')+'%';
 default:return s.benefit;
 }
};

function requirements(w,s){
 const n=levelOf(w,s.id),need={...s.needs};
 if(s.id==='land')Object.assign(need,roads[n]||{});
 if(n&&upgrades.includes(s.id)){
  const baseLand=s.needs.land||0;
  need.land=Math.min(REGIONS.length-1,Math.max(baseLand,baseLand?baseLand+Math.max(0,n-2):n));
 }
 return Object.entries(need).filter(([id,l])=>levelOf(w,id)<l);
}

const zones=new WeakMap();
export function townProjects(w){
 let cached=zones.get(w);
 if(cached?.revision===w.revision)return cached.list;
 const list=SITES.map(s=>{
  const site=w.sites[s.id],n=site.tier,maxed=s.id!=='voyage'&&n>=s.prices.length;
  const cost=maxed?0:s.id==='voyage'?voyageCost(n):s.prices[n];
  const needs=requirements(w,s),active=!maxed&&!needs.length;
  const building=point(s.x,s.y);
  return {...s,site,active,maxed,cost,building,access:accessOf(s),needs,
   stand:point(s.x-.86,s.y+1.35),benefit:maxed?'Максимальный уровень':yieldText(w,s,n+1),
   get remaining(){return Math.max(0,cost-site.paid)}};
 });
 zones.set(w,{revision:w.revision,list});return list;
}
export const projectById=(w,id)=>townProjects(w).find(q=>q.id===id);
export function townBounds(w){
 const [,side,depth]=region(w);
 return {left:-side-10,right:side,top:-depth,bottom:2.23};
}

const groves=[
 [0,-3.45,-2.9,2,2,1.83,true],[0,-.75,-6.3,1,1,1,true],
 [0,-18.65,-8.82,4,5,1.84,false],[0,-19.05,1.8,5,1,1.68,false],
 [1,-13.2,-11.62,6,1,1.56,false],[1,5,-11.55,5,1,1.56,false],
 [2,-15.5,-15.2,4,2,1.45,false],[2,14.8,-14.6,2,3,1.47,false],
 [3,-18.2,-19.2,5,2,1.49,false],[3,15.4,-18.6,3,2,1.42,false],
 [4,-21.0,-23.2,5,2,1.50,false],[4,16.8,-23.2,4,2,1.46,false],
 [5,-24.2,-27.2,6,2,1.52,false],[5,22.8,-27.0,2,2,1.48,false],
 [6,-28.0,-31.8,6,2,1.52,false],[6,24.8,-31.2,3,2,1.48,false],
 [7,-31.0,-35.8,6,2,1.52,false],[7,26.5,-35.8,4,2,1.50,false],
 [8,-35.0,-39.8,7,2,1.52,false],[8,28.5,-39.8,5,2,1.50,false],
 [9,-38.0,-43.8,7,2,1.52,false],[9,24.0,-43.8,5,2,1.50,false],
 [10,-42.0,-48.2,7,2,1.52,false],[10,30.0,-48.2,5,2,1.50,false],
 [11,-45.0,-52.5,7,2,1.52,false],[11,33.0,-52.5,5,2,1.50,false],
 [12,-49.0,-57.2,8,2,1.52,false],[12,35.0,-57.2,6,2,1.50,false],
 [13,-53.0,-62.2,8,2,1.52,false],[13,38.0,-62.2,6,2,1.50,false],
 [14,-56.0,-66.2,8,2,1.52,false],[14,41.0,-66.2,7,2,1.50,false],
 [15,-59.0,-71.2,9,2,1.52,false],[15,44.0,-71.2,7,2,1.50,false]
];
for(let i=1;i<REGIONS.length;i++){
 const side=REGIONS[i][1];
 groves.push([i,-side-9,-9-i*2.1,2,7,1.76,false]);
}
function makeGrove(){
 const out=[],r=rng(44887);
 for(const [tier,x,y,cols,rows,gap,local]of groves){
  for(let z=0;z<rows;z++)for(let i=0;i<cols;i++){
   const p=point(x+i*gap+(r()-.5)*.3,y+(local?-1:1)*z*gap+(r()-.5)*.24);
   const [,side,depth]=REGIONS[tier];
   if(out.some(prev=>distance(prev,p)<1.3))continue;
   if(p.x>=-side-3.1&&p.x<=-side+1.05||p.x>=-side&&p.y<-depth+1.2||p.x>=side-1.2||p.y>2.0)continue;
   if(Math.abs(p.x)<1.85&&p.y<-8)continue;
   if(Math.abs(p.y+17.6)<2.3&&p.x>16)continue;
   if(p.x>28.5&&p.y>-39&&p.y<-30)continue;
   if(p.x>20&&p.x<32&&p.y>-53&&p.y<-44)continue;
   if(SITES.some(s=>Math.abs(s.x-p.x)<1.68&&Math.abs(s.y-p.y)<1.42||distance(p,accessOf(s))<1.72))continue;
   if(TOWN_GOODS.some(t=>distance(p,sourceOf(t))<1.95))continue;
   const hp=local?4:5+tier%3;
   out.push({...p,tier,id:out.length,hp,yield:hp,local:!!local,regrow:0,cycle:0,cutAt:-100});
  }
 }
 return out;
}
const treePlan=makeGrove().sort((a,b)=>a.tier-b.tier).map((t,id)=>({...t,id}));
function generateTrees(tier){return treePlan.filter(t=>t.tier<=tier).map(t=>({...t}))}

function growBoundary(w){
 const area=landOf(w),side=region(w)[1];
 for(const t of w.trees){
  t.retired=false;
  for(let i=t.tier+1;i<=area;i++){
   const edge=-REGIONS[i][1];
   if(t.x>=edge-3.1&&t.x<=edge+1.05){t.retired=true;break}
  }
  t.local=t.x>=-side||t.retired;
  if(t.retired){t.hp=0;t.cutAt=-100}
  if(t.local&&!t.hp)t.regrow=t.cycle=1e8;
 }
}

function makeStall(type,i){
 return {
  x:STALL_X[i],y:3.03,type,stock:0,boards:0,cash:0,
  order:3,orderSize:3,served:0,sales:0,anim:0,wait:0,cashAge:0,
  cashOffset:point(1.84,-.28)
 };
}

export function newTown(){
 const g=newGame(),w=world(g);
 g.version=6;g.introPending=true;g.accounts={opening:0,earned:0,spent:0};
 w.town=true;w.revision=1;w.firstLog=false;w.aim='';w.goalStep=0;
 w.sites=Object.fromEntries(SITES.map(s=>[s.id,{tier:0,paid:0,work:0,latch:false,invested:0}]));
 w.mapLayout={name:REGIONS[0][0],gate:gateOf(w,'north'),eastGate:gateOf(w,'east'),forest:point(-3.45,-2.9),mine:sourceOf('gold')};
 w.player={x:-2.45,y:0,wood:0,meat:0,gold:0,plank:0,feast:0,tools:0,greens:0};
 w.trees=generateTrees(0);growBoundary(w);
 w.stalls=TOWN_GOODS.map((type,i)=>makeStall(type,i));
 w.unlocked=1;
 w.auto.buffer={wood:0,meat:0,gold:0,plank:0,feast:0,tools:0,greens:0};
 Object.assign(w.auto.hauler,{x:-11.7,y:-5.94,slot:0,load:0,boards:0,type:'wood'});
 w.auto.hauler2={x:-10.9,y:-5.94,slot:1,load:0,boards:0,type:'meat'};
 w.auto.hauler3={x:-12.5,y:-5.94,slot:3,load:0,boards:0,type:'plank'};
 w.auto.cutter.tree=0;
 w.auto.cutter2={x:-16.6,y:-9.89,tree:0};
 w.auto.collector.load=0;
 w.auto.collector2={x:8.4,y:-11.49,load:0};
 w.auto.collector3={x:-3.8,y:-11.49,load:0};
 w.auto.collector4={x:-3.1,y:-11.49,load:0};
 w.bank={
  vault:0,loaned:0,overdue:0,policy:'balanced',clock:8,
  interestEarned:0,repaidTotal:0,loansIssued:0,lastInterest:0
 };
 w.ai={droneClock:2.4,autoClock:3.5,autoInvest:false,autoBuilds:0,droneTrips:0};
 w.autoscale={branches:0,progress:0,dividends:0};
 w.space={prep:0,phase:'idle',timer:0,rockets:0,satellites:0,autoLaunch:true,payouts:0};
 w.work={
  chop:0,put:0,stock:0,mine:0,smoke:0,camp:0,carpentry:0,provisions:0,foundry:0,cityfarm:0,
  cutter:0,cutter2:0,focus:'',time:0,send:0,trade:[0,0,0,0,0,0,0],collector:0
 };
 w.raid={clock:56,repair:0,guard:0,eastGuard:0,hit:0,warning:false,interval:56,serial:0,broken:0,front:'north'};
 w.weather={clock:92,active:false,warning:false,left:0,count:0};
 w.wellbeing={warmth:.55,morale:.55,bonus:0,shiftClock:16,fed:0,heated:0};
 w.upkeep={paid:0,shifts:0,lastWage:0,woodUsed:0,foodUsed:0,shiftSales:0};
 w.demand={
  hotType:'',hotLeft:0,hotClock:36,hotReason:'',
  contract:null,contractClock:24,completed:0,shipActive:false
 };
 w.expedition={active:false,left:0,total:30,bounty:0,completed:0};
 w.feedback={deliveries:0,orders:0};w.visit={local:0,wild:0,defended:0};
 return g;
}

const navCache=new WeakMap(),paths=new WeakMap(),guideCache=new WeakMap();
const WALL_X=1.34,WALL_Y=1.13;
function nav(w,skip=null){
 const guided=skip!==null;
 const cache=guided?guideCache:navCache;
 const key=guided?skip.join('/'):null,prev=cache.get(w);
 if(prev&&prev.rev===w.revision&&prev.key===key)return prev;
 const shapes=townProjects(w).filter(q=>q.site.tier||q.site.work>0).map(q=>q.building);
 const [,side,depth]=region(w);
 const riverX=-side-1.12;
 const stream=(lo,hi)=>shapes.push({x:riverX,y:(hi+lo)/2,hx:1.7,hy:(hi-lo)/2,water:true});
 stream(-depth-2,-.81);stream(1.33,5);
 if(guided)for(const p of townProjects(w)){
  if(p.active&&!p.site.work&&!skip.includes(p.id))shapes.push({...p.access,hx:1.02,hy:1.02});
 }
 const b=townBounds(w),stride=Math.ceil((b.right-b.left)*2)+1,rows=Math.ceil((2.5-b.top)*2)+1;
 const grid=new Uint8Array(stride*rows);
 const coords=i=>({x:b.left+(i%stride)*.5,y:b.top+Math.floor(i/stride)*.5});
 for(const obj of shapes){
  const {x,y,hx=WALL_X,hy=WALL_Y}=obj;
  for(let j=Math.max(0,Math.floor((y-b.top-hy)*2));j<rows&&b.top+j*.5<y+hy;j++)
   for(let i=Math.max(0,Math.floor((x-b.left-hx)*2));i<stride&&b.left+i*.5<x+hx;i++)
    if(Math.abs(b.left+i*.5-x)<hx&&Math.abs(b.top+j*.5-y)<hy)grid[j*stride+i]=1;
 }
 function node(p){
  const i=clamp(Math.round((p.x-b.left)*2),0,stride-1),j=clamp(Math.round((p.y-b.top)*2),0,rows-1);
  let index=i+j*stride;
  if(!grid[index])return index;
  let score=Infinity;
  for(let z=Math.max(0,j-4);z<Math.min(rows,j+5);z++)for(let a=Math.max(0,i-4);a<Math.min(stride,i+5);a++){
   const k=a+z*stride;if(grid[k])continue;
   const d=distance(coords(k),p);if(d<score){index=k;score=d}
  }
  return index;
 }
 const data={shapes,b,stride,rows,grid,node,coords,rev:w.revision,key};
 cache.set(w,data);return data;
}
function clearLine(a,b,shapes){
 for(const o of shapes){
  let lo=0,hi=1;
  for(const key of ['x','y']){
   const half=key==='x'?(o.hx||WALL_X):(o.hy||WALL_Y);
   const delta=b[key]-a[key],from=o[key]-a[key];
   if(Math.abs(delta)<1e-7){if(Math.abs(from)>=half){lo=2;break}continue;}
   const x=(from-half)/delta,y=(from+half)/delta;
   lo=Math.max(lo,Math.min(x,y));hi=Math.min(hi,Math.max(x,y));
   if(lo>=hi)break;
  }
  if(lo<hi)return false;
 }
 return true;
}
export function route(w,a,b){
 const skip=a===w.player?townProjects(w).filter(q=>distance(a,q.access)<1.54||distance(b,q.access)<1.54).map(q=>q.id):null;
 const {shapes,stride,rows,grid,coords,node}=nav(w,skip);
 if(clearLine(a,b,shapes))return [b];
 const start=node(a),end=node(b),prev=new Int32Array(grid.length).fill(-1),todo=new Int32Array(grid.length);
 let n=1;todo[0]=start;prev[start]=start;
 for(let k=0;k<n&&prev[end]===-1;k++){
  const p=todo[k],i=p%stride,j=(p-i)/stride;
  for(const q of [i>0?p-1:-1,i<stride-1?p+1:-1,j>0?p-stride:-1,j<rows-1?p+stride:-1]){
   if(q<0||prev[q]>=0||grid[q])continue;
   prev[q]=p;todo[n++]=q;
  }
 }
 if(prev[end]===-1)return [b];
 const rev=[b];let last=b;
 for(let p=end;p!==start;p=prev[p]){
  const candidate=coords(prev[p]);
  if(!clearLine(last,candidate,shapes)){last=coords(p);rev.push(last)}
 }
 if(!clearLine(last,a,shapes))rev.push(coords(start));
 return rev.reverse();
}
export function waypoint(w,a,b){
 if(!b)return a;
 let cache=paths.get(a);
 if(!cache||cache.revision!==w.revision||distance(b,cache.end)>.1||distance(a,cache.last)>1.25||cache.until<w.elapsed){
  cache={revision:w.revision,end:{...b},path:route(w,a,b),until:w.elapsed+1.05};paths.set(a,cache)
 }
 cache.last=point(a.x,a.y);
 while(cache.path.length>1&&distance(a,cache.path[0])<.24)cache.path.shift();
 return cache.path[0]||b;
}
function limit(w,p){
 const {b,shapes}=nav(w);
 p.x=clamp(p.x,b.left,b.right);p.y=clamp(p.y,b.top,b.bottom);
 for(const o of shapes){
  const dx=p.x-o.x,dy=p.y-o.y,rx=(o.hx?o.hx-.1:1.22)-Math.abs(dx),ry=(o.hy?o.hy-.1:1.015)-Math.abs(dy);
  if(rx<=0||ry<=0)continue;
  if(rx<ry)p.x+=dx<0?-rx:rx;else p.y+=dy<0?-ry:ry;
 }
}
function walk(w,p,to,speed,dt){
 if(distance(p,to)<.32)return true;
 const next=waypoint(w,p,to),q=Math.min(1,speed*dt/(distance(p,next)||1));
 p.x+=(next.x-p.x)*q;p.y+=(next.y-p.y)*q;limit(w,p);
 return distance(p,to)<.32;
}
function closest(p,points,test){
 let best,d=Infinity;
 for(const q of points)if(!test||test(q)){
  const x=(p.x-q.x)**2+(p.y-q.y)**2;if(x<d){best=q;d=x}
 }
 return best;
}

export const townGateMax=w=>100+55*levelOf(w,'wall')+26*levelOf(w,'outpost')+20*levelOf(w,'satcom');
export const nextWave=w=>Math.max(44,76-2.5*landOf(w));
export function threat(w){
 return landOf(w)===0?'':w.raid.repair>0?'repair':w.enemies.length?'wave':w.raid.clock<=14?'warning':'';
}

function deliverCash(g,w,s,amount,emit,worker=null){
 if(!amount)return;
 s.cash-=amount;if(!s.cash)s.cashAge=0;
 if(worker){worker.load+=amount}
 else{g.money+=amount;w.stats.collected+=amount}
 const from={...cashStand(s),z:.56},to=worker||w.player;
 emit('cashFlight',{from,to,amount:Math.min(10,amount),kind:worker?'collector':'pickup',duration:.29});
 if(!worker)emit('wallet',{from,to,amount,worker:false});
}
function addStock(w,s,n,from,emit){
 s.stock+=n;w.stats.delivered+=n;w.feedback.deliveries+=n;
 emit('deliver',{from,to:s,type:s.type,count:n});
}

export function townLedger(g){
 const w=world(g),a=w.auto,bk=w.bank||{vault:0,loaned:0};
 const carried=(a.collector?.load||0)+(a.collector2?.load||0)+(a.collector3?.load||0)+(a.collector4?.load||0);
 const tills=w.stalls.reduce((n,s)=>n+s.cash,0);
 const bankTotal=(bk.vault||0)+(bk.loaned||0);
 const liquid=g.money+tills+carried+bankTotal;
 const builtSpent=Object.values(w.sites).reduce((n,s)=>n+s.invested+s.paid,0);
 const upkeepSpent=w.upkeep?.paid||0;
 const spent=builtSpent+upkeepSpent;
 return {
  liquid,wallet:g.money,tills,carried,vault:bk.vault||0,loaned:bk.loaned||0,bankTotal,
  spent,builtSpent,upkeepSpent,earned:g.accounts.earned,
  error:g.accounts.earned-liquid-spent,drift:g.accounts.spent-spent
 };
}

// Closed-loop Northern Bank, Citizen Loans, Credit Rating & Autonomous Branch Scaling.
function updateBankAndAutoscale(g,w,dt,emit){
 const bankLvl=levelOf(w,'bank');
 if(!bankLvl)return;
 const bk=w.bank;
 bk.clock-=dt;
 if(bk.clock>0)return;
 bk.clock=8;

 const cp=creditProfile(w);
 const policyShare=bk.policy==='safe'?.28:bk.policy==='growth'?.72:.52;
 // Service active loans: borrowers repay principal + interest back into the Bank vault!
 if(bk.loaned>0){
  const repayBase=Math.max(1,Math.ceil(bk.loaned*.18*cp.repayRate));
  const principalBack=Math.min(bk.loaned,repayBase);
  bk.loaned-=principalBack;
  bk.vault+=principalBack;
  bk.repaidTotal+=principalBack;
  // Overdue tracking (restructured, never destroyed):
  const delayed=Math.max(0,Math.ceil(bk.loaned*(1-cp.repayRate)*.25));
  bk.overdue=delayed;
  // Interest yield paid by thriving citizen borrowers & businesses:
  const interest=Math.max(1,Math.round((principalBack+bk.loaned*.22)*cp.yieldRate));
  bk.vault+=interest;
  g.accounts.earned+=interest;
  bk.interestEarned+=interest;
  bk.lastInterest=interest;
 }else{
  bk.lastInterest=0;bk.overdue=0;
 }

 // Issue new productive loans to citizens & local enterprises from Bank vault:
 const totalBank=bk.vault+bk.loaned;
 const maxLoanCap=Math.round((120+populationOf(w)*18+bankLvl*380+levelOf(w,'exchange')*900)*(cp.score/65));
 const targetLoan=Math.min(maxLoanCap,Math.floor(totalBank*policyShare));
 if(bk.loaned<targetLoan&&bk.vault>20){
  const issue=Math.min(bk.vault-10,targetLoan-bk.loaned,Math.max(5,Math.ceil(bk.vault*.35)));
  if(issue>0){
   bk.vault-=issue;
   bk.loaned+=issue;
   bk.loansIssued+=issue;
  }
 }

 // Self-scaling city infrastructure: high credit rating + roads + loans spawn autonomous civic/market branches!
 const roadLvl=levelOf(w,'highway'),aiLvl=levelOf(w,'aicenter');
 const maxBranches=Math.min(48,landOf(w)*2+bankLvl*2+roadLvl*2+aiLvl*3);
 if(bk.loaned>=40&&cp.score>=55&&w.autoscale.branches<maxBranches){
  w.autoscale.progress+=dt+(.22+roadLvl*.12+aiLvl*.18)*(cp.score/70);
  const threshold=2.8+w.autoscale.branches*.35;
  if(w.autoscale.progress>=threshold){
   w.autoscale.progress=0;
   w.autoscale.branches++;
   w.revision++;
   emit('townNotice',{text:'Инфраструктура выросла сама: открыт городской филиал №'+w.autoscale.branches});
  }
 }
 // Autonomous branches generate local commerce dividends straight into the Bank!
 if(w.autoscale.branches>0&&w.firstLog){
  const div=Math.max(1,Math.round(w.autoscale.branches*(1.4+roadLvl*.5+aiLvl*.9)*(cp.score/75)));
  bk.vault+=div;
  g.accounts.earned+=div;
  w.autoscale.dividends+=div;
 }
}

// AI Center: aerial drones (cash banking + shelf restocking) & automatic infrastructure scaling.
function updateAI(g,w,dt,emit){
 const aiLvl=levelOf(w,'aicenter');
 if(!aiLvl)return;
 const ai=w.ai,drones=droneCount(w);
 ai.droneClock-=dt;
 if(ai.droneClock<=0){
  ai.droneClock=Math.max(.85,2.5-aiLvl*.20);
  for(let d=0;d<drones;d++){
   // 1. Aerial Fintech Drone sweeps largest register straight into Northern Bank!
   const richStall=w.stalls.filter((s,i)=>stallOpen(w,i)&&s.cash>=15).sort((a,b)=>b.cash-a.cash)[0];
   if(richStall&&levelOf(w,'bank')>0){
    const take=Math.min(richStall.cash,80+aiLvl*95);
    richStall.cash-=take;if(!richStall.cash)richStall.cashAge=0;
    w.bank.vault+=take;w.auto.income+=take;w.stats.collected+=take;ai.droneTrips++;
    emit('cashFlight',{from:{...cashStand(richStall),z:1.2},to:{...specs.bank,z:1.5},amount:Math.min(8,take),kind:'collector',duration:.26});
    emit('wallet',{amount:take,worker:true,toBank:true,from:cashStand(richStall),to:specs.bank});
   }
   // 2. Aerial Cargo Drone restocks hungriest supermarket shelf from buffer!
   const cap=shelfOf(w);
   const hungry=w.stalls.map((s,i)=>({s,i})).filter(o=>stallOpen(w,o.i)&&(w.auto.buffer[o.s.type]||0)>0&&o.s.stock<cap)
    .sort((a,b)=>a.s.stock-b.s.stock)[0];
   if(hungry){
    const k=hungry.s.type,move=Math.min(w.auto.buffer[k],cap-hungry.s.stock,4+aiLvl*3);
    if(move>0){
     w.auto.buffer[k]-=move;
     addStock(w,hungry.s,move,specs.aicenter,emit);
     ai.droneTrips++;
    }
   }
  }
 }
 // AI Autonomous Infrastructure Scaling (invests surplus Bank profits into lagging city systems):
 ai.autoClock-=dt;
 if(ai.autoClock<=0){
  ai.autoClock=Math.max(1.8,4.2-aiLvl*.28);
  if(!ai.autoInvest||w.work.focus)return;
  const candidates=townProjects(w)
   .filter(q=>q.active&&!q.site.work&&q.id!=='voyage'&&q.id!=='land')
   .sort((a,b)=>a.remaining-b.remaining);
  const pick=candidates[0];
  if(pick&&bankBalance(w)>=Math.ceil(pick.remaining*1.35)){
   investProject(g,pick.id,emit,true);
   ai.autoBuilds++;
  }
 }
}

// SpaceX Spaceport: Rocket assembly, vertical launch, satellite deployment & booster landing!
export function triggerRocketLaunch(g,emit=()=>{}){
 const w=world(g),sp=w.space;
 if(!levelOf(w,'spaceport')||sp.phase!=='idle'||sp.prep<100)return false;
 sp.prep=0;sp.phase='launch';sp.timer=0;
 emit('townNotice',{text:'Космодром: пуск ракеты-носителя! Вывод спутника на орбиту'});
 return true;
}

function updateSpaceport(g,w,dt,emit){
 const spLvl=levelOf(w,'spaceport');
 if(!spLvl)return;
 const sp=w.space,b=w.auto.buffer;
 if(sp.phase==='idle'){
  if(sp.prep<100){
   const fuelBoost=((b.tools||0)>0?1.35:1)*((b.gold||0)>0?1.2:1)*(1+levelOf(w,'aicenter')*.15);
   const rate=(3.8+spLvl*1.15)*fuelBoost;
   sp.prep=Math.min(100,sp.prep+rate*dt);
   if(sp.prep>=100&&b.tools>=2)b.tools-=1;
  }
  if(sp.prep>=100&&sp.autoLaunch)triggerRocketLaunch(g,emit);
  return;
 }
 sp.timer+=dt;
 if(sp.phase==='launch'&&sp.timer>=5.2){
  sp.phase='landing';sp.timer=0;
  sp.rockets++;sp.satellites++;
  const payout=Math.round((1800+spLvl*1450+sp.satellites*420)*(1+levelOf(w,'satcom')*.25));
  g.accounts.earned+=payout;
  if(levelOf(w,'bank')>0)w.bank.vault+=payout;
  else g.money+=payout;
  sp.payouts+=payout;
  emit('townNotice',{text:'Спутник №'+sp.satellites+' на орбите! Интернет '+internetCoverage(w)+'% · контракт +'+payout+' в Банк'});
 }else if(sp.phase==='landing'&&sp.timer>=4.6){
  sp.phase='idle';sp.timer=0;
  emit('townNotice',{text:'Первая ступень успешно села на площадку Космодрома!'});
 }
}

// Remote Strategist investment action (one-click funding from Bank + Wallet without walking).
export function investProject(g,id,emit=()=>{},fromAI=false){
 const w=world(g),q=projectById(w,id);
 if(!q||!q.active||q.site.work>0)return false;
 const avail=availableFunds(g);
 if(avail<=0)return false;
 q.site.latch=false;
 const pay=Math.min(avail,q.remaining);
 if(pay<=0)return false;
 spendFunds(g,pay,true);
 q.site.paid+=pay;
 emit('invest',{from:levelOf(w,'bank')?specs.bank:w.player,to:{...q.stand,z:.55},site:q.id,amount:Math.min(6,pay),duration:.25});
 if(q.remaining===0){
  q.site.work=workSeconds;w.revision++;
  if(w.work.focus===q.id)w.work.focus='';
  emit('buildStart',{id:q.id,from:q.stand,to:q.building,units:q.cost,remote:true,fromAI});
 }
 return true;
}

const HOT_REASONS={
 wood:'Стройка кварталов · лес нарасхват',
 meat:'Гастро-фестиваль · высокий спрос на дичь',
 gold:'Банковский резерв · скупают слитки',
 plank:'Новые эко-дома · ажиотаж на мебель',
 feast:'Городской праздник · деликатесы нарасхват',
 tools:'Модернизация цехов · нужны приборы',
 greens:'Тренд здоровья · бум на свежую эко-зелень!'
};

function updateDemand(g,w,dt,emit){
 const d=w.demand;
 const open=TOWN_GOODS.filter((_,i)=>stallOpen(w,i));
 if(open.length>=2&&w.firstLog){
  if(d.hotLeft>0){
   d.hotLeft=Math.max(0,d.hotLeft-dt);
   if(!d.hotLeft)d.hotType='';
  }else{
   d.hotClock-=dt;
   if(d.hotClock<=0){
    const pick=open[(w.feedback.orders+landOf(w)+1)%open.length];
    d.hotType=pick;d.hotLeft=34+4*levelOf(w,'exchange');
    d.hotClock=Math.max(18,40-3*levelOf(w,'exchange'));
    d.hotReason=HOT_REASONS[pick];
    emit('townNotice',{text:d.hotReason+' (цена выше!)'});
   }
  }
 }
 if(landOf(w)<2)return;
 if(d.contract){
  d.contract.left-=dt;
  if(d.contract.left<=0){
   d.contract=null;d.shipActive=false;
   d.contractClock=Math.max(14,28-2*levelOf(w,'exchange'));
  }
  return;
 }
 d.contractClock-=dt;
 if(d.contractClock<=0&&open.length){
  const isShip=levelOf(w,'port')>0&&(d.completed%2===0||levelOf(w,'port')>=3);
  const idx=(d.completed+open.length-1)%open.length;
  const type=open[idx];
  const target=6+Math.min(22,landOf(w)*2+levelOf(w,'market')*2+(isShip?6:0));
  const unitVal=basePriceOf(w,type);
  const reward=Math.round(target*unitVal*(.60+.12*levelOf(w,'exchange')+(isShip?.30+.08*levelOf(w,'port'):0)));
  d.contract={
   kind:isShip?'ship':'caravan',
   title:isShip?'Океанское судно':'Оптовый заказ',
   type,target,done:0,reward,left:isShip?75:62,totalTime:isShip?75:62
  };
  d.shipActive=isShip;
  emit('townNotice',{text:(isShip?'Судно в гавани: ждёт ':'Пришёл караван: ждёт ')+target+' ед. ('+GOOD_LABELS[type]+') · +'+reward});
 }
}

function advanceContract(g,w,stallIndex,type,count,emit){
 const c=w.demand?.contract;
 if(!c||c.type!==type)return;
 c.done=Math.min(c.target,c.done+count);
 if(c.done>=c.target){
  const s=w.stalls[stallIndex],reward=c.reward;
  g.accounts.earned+=reward;
  if(levelOf(w,'bank')>0&&internetCoverage(w)>=25){
   w.bank.vault+=reward;
  }else{
   s.cash+=reward;
  }
  w.demand.completed++;
  const label=c.title;
  w.demand.contract=null;w.demand.shipActive=false;
  w.demand.contractClock=Math.max(12,26-2*levelOf(w,'exchange'));
  emit('receipt',{from:{x:s.x,y:s.y+1.4,z:1.2},to:levelOf(w,'bank')>0&&internetCoverage(w)>=25?{...specs.bank,z:1.1}:{...cashStand(s),z:.55},amount:Math.min(12,reward),kind:'sale',duration:.4});
  emit('townNotice',{text:label+' выполнен! Премия +'+reward+' монет'});
 }
}

function trade(g,w,dt,emit){
 const n=levelOf(w,'market'),port=levelOf(w,'port'),co=levelOf(w,'voyage'),ex=levelOf(w,'exchange');
 const net=internetCoverage(w),loanBoost=w.bank?.loaned>0?1+Math.min(.55,w.bank.loaned/4500):1;
 const popBoost=(1+Math.min(.85,populationOf(w)*.007))*loanBoost*(1+net*.005);
 for(let i=0;i<TOWN_GOODS.length;i++){
  if(!stallOpen(w,i))continue;
  const s=w.stalls[i];if(s.cash)s.cashAge+=dt;
  if(!w.firstLog)continue;
  s.anim=Math.max(0,s.anim-dt);s.wait=Math.max(0,s.wait-dt);
  w.work.trade[i]=Math.max(0,w.work.trade[i]-dt);
  if(!s.stock||s.wait||w.work.trade[i]||w.raid.repair>0||s.cash>=tillLimit(w))continue;
  const hot=w.demand?.hotType===s.type&&w.demand.hotLeft>0?1.32:1;
  w.work.trade[i]=.28/((1+n*.13+port*.11+ex*.09)*(1+voyageSpeed(co))*popBoost*hot);
  const batchCap=1+(port>=1?1:0)+(port>=3||ex>=2?1:0)+(net>=60?1:0);
  const count=Math.min(s.stock,s.order,batchCap);
  s.stock-=count;s.order-=count;s.sales+=count;w.sold+=count;g.totalSales+=count;
  emit('sell',{from:s,to:{x:s.x,y:s.y+1.25},type:s.type,count});
  let amount=count*priceOf(w,s.type);
  advanceContract(g,w,i,s.type,count,emit);
  if(s.order===0){
   s.served++;w.feedback.orders++;s.anim=1;
   s.wait=.56/((1+n*.11+ex*.07)*(1+voyageSpeed(co))*hot*(1+net*.004));
   const bonus=1+Math.min(n,5)+Math.floor(i*.8)+(s.served%5===0?3+Math.min(co,16)+ex*2:0);
   amount+=bonus;
   s.order=3+(s.served+2*i)%3+Math.min(5,n)+(hot>1?1:0);s.orderSize=s.order;
   emit('orderReward',{bonus,orders:w.feedback.orders,to:cashStand(s),at:s});
   emit('customer',s);
  }
  g.accounts.earned+=amount;
  // Satellite internet enables instant digital fintech settlement straight into Northern Bank!
  if(levelOf(w,'bank')>0&&net>=35){
   const digital=Math.floor(amount*Math.min(.75,net*.0075));
   w.bank.vault+=digital;w.auto.income+=digital;
   s.cash+=amount-digital;
  }else{
   s.cash+=amount;
  }
  w.upkeep.shiftSales=(w.upkeep.shiftSales||0)+amount;
  emit('receipt',{from:{x:s.x,y:s.y+1.25,z:1},to:{...cashStand(s),z:.48},amount,kind:'sale',duration:.32});
 }
}

function updateWeatherAndWellbeing(g,w,dt,emit){
 const area=landOf(w),wb=w.wellbeing,wx=w.weather;
 if(area>=4){
  if(wx.active){
   wx.left-=dt;
   if(wx.left<=0){
    wx.active=false;wx.warning=false;wx.clock=Math.max(58,88-area*1.5);
    emit('townNotice',{text:'Буран стих. Магистрали и купола работают на полную'});
   }
  }else{
   wx.clock-=dt;
   if(wx.clock<=10&&!wx.warning){
    wx.warning=true;
    const safe=levelOf(w,'hearth')||internetCoverage(w)>=50;
    emit('townNotice',{text:safe?'Метеосводка: идёт буран · энергосеть держит тепло':'Надвигается буран · построй энерго-теплосеть'});
   }
   if(wx.clock<=0){wx.active=true;wx.warning=false;wx.left=24;wx.count++;}
  }
 }
 wb.shiftClock-=dt;
 if(wb.shiftClock>0)return;
 wb.shiftClock=16;
 const b=w.auto.buffer,hearth=levelOf(w,'hearth'),tavern=levelOf(w,'tavern'),farm=levelOf(w,'cityfarm');
 const woodNeed=hearth?1+Math.floor(hearth/3)+(wx.active?1:0):area>=4?1:0;
 if(woodNeed>0&&b.wood>=woodNeed){
  b.wood-=woodNeed;w.upkeep.woodUsed+=woodNeed;wb.heated++;
  wb.warmth=clamp(wb.warmth+.30,0,1);
 }else if(hearth){
  wb.warmth=clamp(wb.warmth+(b.wood>0?.10:-.12),.30,1);
 }else{
  wb.warmth=clamp(wb.warmth-(wx.active?.20:.05),.18,.65);
 }
 // Eco City Farms & Gastronomy feed the population:
 if(farm&&b.greens>=1){
  b.greens-=1;w.upkeep.foodUsed+=1;wb.fed++;wb.morale=clamp(wb.morale+.38,0,1);
 }else if(tavern&&b.feast>=1){
  b.feast-=1;w.upkeep.foodUsed+=1;wb.fed++;wb.morale=clamp(wb.morale+.32,0,1);
 }else if(tavern&&b.meat>=1){
  b.meat-=1;w.upkeep.foodUsed+=1;wb.fed++;wb.morale=clamp(wb.morale+.24,0,1);
 }else if(farm||tavern){
  wb.morale=clamp(wb.morale-.08,.35,1);
 }else{
  wb.morale=clamp(.45+levelOf(w,'home')*.03,.45,.75);
 }
 // Zero-loss bonus circulation: worker bonuses circulate through the Bank & Market instead of disappearing!
 const turnover=w.upkeep.shiftSales||0;w.upkeep.shiftSales=0;
 if(turnover>0&&(levelOf(w,'bank')>0||tavern>0)){
  wb.bonus=clamp(wb.bonus+.25,0,1);
  w.upkeep.shifts++;
 }else if(turnover===0){
  wb.bonus=clamp(wb.bonus-.06,0,1);
 }
}

export function wellbeingReport(g){
 const w=world(g),wb=w.wellbeing,eff=productivityOf(w),pop=populationOf(w),cp=creditProfile(w);
 const pct=Math.round(eff*100);
 const mood=pct>=260?'Космо-мегаполис':pct>=200?'Процветание':pct>=150?'Сытый подъём':pct>=120?'Тёплый быт':w.weather?.active&&(wb.warmth||0)<.4?'Стужа':'Базовый темп';
 return {
  population:pop,productivity:eff,pct,mood,
  warmth:Math.round((wb.warmth||.5)*100),
  morale:Math.round((wb.morale||.5)*100),
  credit:cp,
  internet:internetCoverage(w),
  branches:w.autoscale?.branches||0,
  blizzard:!!w.weather?.active
 };
}

function updateExpedition(g,w,dt,emit){
 const ex=w.expedition;
 if(!ex?.active)return;
 ex.left-=dt;
 if(ex.left>0)return;
 ex.active=false;ex.left=0;ex.completed++;
 const bounty=ex.bounty;ex.bounty=0;
 if(bounty>0){
  g.accounts.earned+=bounty;
  if(levelOf(w,'bank')>0){
   w.bank.vault+=bounty;w.stats.collected+=bounty;
  }else if(levelOf(w,'treasury')>0){
   g.money+=bounty;w.stats.collected+=bounty;
   emit('wallet',{from:specs.voyage,to:w.player,amount:bounty,worker:true});
  }else{
   w.stalls[0].cash+=bounty;
  }
  emit('townNotice',{text:'Арктическая миссия вернулась! Грант +'+bounty+' зачислен'});
 }
}

function fell(w,tr,emit){
 if(tr.hp>0)return;
 tr.hp=0;tr.cutAt=w.elapsed;
 tr.cycle=tr.local?1e8:92+(tr.id%7)*8;
 tr.regrow=tr.cycle;emit('tree',tr);
}
function harvest(w,dt,emit){
 const p=w.player,job=w.work;job.chop+=dt;w.timers.harvest=job.chop;
 const room=townCapacity(w)-townBag(p);
 if(room<=0)return;
 const interval=harvestInterval(w);
 if(job.chop<interval)return;
 const tr=closest(p,w.trees,t=>t.regrow<=0&&Math.abs(p.x-t.x)<1.37&&Math.abs(p.y-t.y)<1.37);
 if(!tr||distance(p,tr)>1.27)return;
 if(!w.firstLog){w.firstLog=true;w.stalls[0].wait=1.35}
 const yieldBonus=tr.hp===1?Math.floor((levelOf(w,'mill')+1)/2):0,n=Math.min(room,1+yieldBonus);
 tr.hp--;p.wood+=n;w.stats.gathered+=n;
 if(tr.local)w.visit.local+=n;else w.visit.wild+=n;
 job.chop=0;w.timers.harvest=0;
 emit('harvest',{from:tr,to:p,type:'wood'});fell(w,tr,emit);
}
function stockTake(w,dt,emit){
 const p=w.player,a=w.auto,job=w.work;
 job.stock=Math.max(0,job.stock-dt);
 if(job.stock>0)return;
 for(let i=0;i<TOWN_GOODS.length;i++){
  if(!stallOpen(w,i))continue;
  const type=TOWN_GOODS[i],spot=sourceOf(type);
  if(!a.buffer[type]||!near(p,spot,.95))continue;
  const n=Math.min(a.buffer[type],townCapacity(w)-townBag(p),1+Math.floor(a.buffer[type]/6));
  if(n<=0)break;
  a.buffer[type]-=n;p[type]=(p[type]||0)+n;w.stats.gathered+=n;job.stock=.082;
  emit('harvest',{from:spot,to:p,type});break;
 }
}
export function atDelivery(s,p){
 const q=deliveryArea(s);
 return Math.abs(q.x-p.x)<=.96&&Math.abs(q.y-p.y)<=.76;
}
function transferAtMarket(g,w,dt,emit){
 const p=w.player;w.work.put=Math.max(0,w.work.put-dt);
 for(let i=0;i<TOWN_GOODS.length;i++){
  if(!stallOpen(w,i))continue;
  const s=w.stalls[i],k=s.type;
  if(s.cash&&near(p,cashAccess(s),.86))deliverCash(g,w,s,s.cash,emit,null);
  if(p[k]>0&&atDelivery(s,p)&&w.work.put<=0){
   const n=Math.max(1,Math.ceil(p[k]/10));p[k]-=n;
   addStock(w,s,n,p,emit);w.work.put=.054;
  }
 }
}

function onBuilt(g,w,q,emit){
 const s=q.site,prevCost=q.cost;
 s.invested+=s.paid;s.paid=0;s.work=0;s.tier++;s.latch=true;w.revision++;
 if(q.id==='land'){
  const nextNorth=gateOf(w,'north'),nextEast=gateOf(w,'east');
  if(w.enemies.length){
   for(const e of w.enemies){
    if(e.front==='east')e.x+=nextEast.x-(w.mapLayout.eastGate?.x??nextEast.x);
    else e.y+=nextNorth.y-w.mapLayout.gate.y;
   }
  }
  w.mapLayout.name=region(w)[0];w.mapLayout.gate=nextNorth;w.mapLayout.eastGate=nextEast;
  w.trees.push(...generateTrees(s.tier).filter(t=>t.tier===s.tier));growBoundary(w);
  w.raid.clock=nextWave(w);w.raid.interval=w.raid.clock;w.raid.warning=false;
 }
 if(q.id==='smoke'&&s.tier===1)w.auto.buffer.meat=Math.min(storageOf(w),w.auto.buffer.meat+4);
 if(q.id==='mine'&&s.tier===1)w.auto.buffer.gold=Math.min(storageOf(w),w.auto.buffer.gold+3);
 if(q.id==='carpentry'&&s.tier===1)w.auto.buffer.plank=Math.min(storageOf(w),w.auto.buffer.plank+3);
 if(q.id==='provisions'&&s.tier===1)w.auto.buffer.feast=Math.min(storageOf(w),w.auto.buffer.feast+3);
 if(q.id==='foundry'&&s.tier===1)w.auto.buffer.tools=Math.min(storageOf(w),w.auto.buffer.tools+2);
 if(q.id==='cityfarm'&&s.tier===1)w.auto.buffer.greens=Math.min(storageOf(w),(w.auto.buffer.greens||0)+4);
 if(q.id==='spaceport'&&s.tier===1)w.space.prep=Math.max(w.space.prep,75);
 w.unlocked=openStallCount(w);
 if(q.id==='wall'||q.id==='outpost'||q.id==='satcom')w.gate=townGateMax(w);
 if(q.id==='tavern'||q.id==='cityfarm')w.wellbeing.morale=clamp(w.wellbeing.morale+.25,0,1);
 if(q.id==='hearth')w.wellbeing.warmth=clamp(w.wellbeing.warmth+.3,0,1);
 if(q.id==='voyage'){
  w.expedition={active:true,left:26,total:26,bounty:Math.round(prevCost*.45),completed:w.expedition?.completed||0};
  emit('townNotice',{text:'Арктическая миссия №'+s.tier+' вышла в море!'});
 }
 const a=w.auto;
 if(q.id==='lodge'&&s.tier===1)Object.assign(a.cutter,q.access);
 if((q.id==='camp'&&s.tier===1)||(q.id==='lodge'&&s.tier===4))Object.assign(a.cutter2,accessOf(specs.camp));
 if(q.id==='depot'&&s.tier===1)Object.assign(a.hauler,q.access);
 if((q.id==='depot'&&s.tier===3)||(q.id==='highway'&&s.tier===2)||(q.id==='pass'&&s.tier===1))Object.assign(a.hauler2,accessOf(specs.depot));
 if((q.id==='depot'&&s.tier===6)||(q.id==='exchange'&&s.tier===1))Object.assign(a.hauler3,accessOf(specs.depot));
 if((q.id==='bank'&&s.tier===1&&!levelOf(w,'treasury'))||(q.id==='treasury'&&s.tier===1&&!levelOf(w,'bank')))Object.assign(a.collector,q.access);
 if((q.id==='treasury'&&s.tier===1&&levelOf(w,'bank')>=1)||(q.id==='treasury'&&s.tier===3))Object.assign(a.collector2,accessOf(specs.bank));
 if((q.id==='bank'&&s.tier===4)||(q.id==='treasury'&&s.tier===5))Object.assign(a.collector3,accessOf(specs.bank));
 if((q.id==='bank'&&s.tier===7)||(q.id==='aicenter'&&s.tier===2))Object.assign(a.collector4,accessOf(specs.bank));
 const roles={lodge:'cutter',depot:'hauler',market:'seller',treasury:'collector',warehouse:'warehouse',mill:'processor'};
 if(roles[q.id])a.staff[roles[q.id]]=s.tier;
 if(q.id==='bank'&&!a.staff.collector)a.staff.collector=1;
 g.upgrades.tool=levelOf(w,'workshop');g.upgrades.bag=levelOf(w,'home');
 w.aim=w.aim===q.id?'':w.aim;w.work.focus='';
 emit('built',{id:q.id,name:q.name,tier:s.tier,from:q.stand,to:q.building});
}

export const workSeconds=1.18;
function construction(g,w,dt,emit){
 const f=w.work;let current=null;
 for(const q of townProjects(w)){
  const site=q.site;
  if(!atSite(w.player,q.access,1.00))site.latch=false;
  if(site.work>0){
   site.work-=dt;
   if(site.work<=0)onBuilt(g,w,q,emit);
   continue;
  }
  if(q.active&&!site.latch&&q.remaining&&atSite(w.player,q.access))current=q;
 }
 if(current?.id===w.aim)w.aim='';
 const funds=availableFunds(g);
 if(!current||!funds){f.focus='';f.time=0;f.send=0;return}
 if(f.focus!==current.id){f.focus=current.id;f.time=0;f.send=0}
 f.time+=dt;f.send-=dt;if(f.send>0)return;
 const q=current,site=q.site;
 const step=f.time<.22?1:Math.ceil(q.cost*(f.time<.53?.03:.115));
 const n=Math.min(funds,q.remaining,step);
 spendFunds(g,n,false);
 site.paid+=n;f.send=.070;
 emit('invest',{from:w.player,to:{...q.stand,z:.55},site:q.id,amount:Math.min(6,n),duration:.25});
 if(q.remaining===0){
  site.work=workSeconds;w.revision++;f.focus='';
  emit('buildStart',{id:q.id,from:q.stand,to:q.building,units:q.cost});
 }
}

function defend(g,w,dt,emit){
 const area=landOf(w);
 if(!area)return;
 const r=w.raid,wall=levelOf(w,'wall'),watch=levelOf(w,'watch'),outpost=levelOf(w,'outpost'),gear=levelOf(w,'gear');
 const satBoost=1+internetCoverage(w)*.008+levelOf(w,'aicenter')*.10;
 const front=r.front==='east'&&area>=5?'east':'north';
 const guard=guardPoint(w,front);
 const at=distance(w.player,guard)<2.25+gear*.24,mx=townGateMax(w);
 if(r.repair>0){
  r.repair=Math.max(0,r.repair-dt*(at?4:1+(watch+outpost)*.18)*satBoost);
  w.gate=mx*(1-r.repair/18);
  if(!r.repair)emit('townNotice',{text:'Периметр восстановлен. Все линии работают!'});
  return;
 }
 if(!w.enemies.length){
  w.gate=Math.min(mx,w.gate+dt*(at?26:3+watch+outpost)*satBoost);
  r.clock=Math.max(0,r.clock-dt);
  if(r.clock<=14&&!r.warning){
   r.front=area>=5&&(w.wave+1)%2===0?'east':'north';
   r.warning=true;
   emit('townNotice',{text:r.front==='east'?'Стая движется к Восточному редуту':'Стая на подходе к северному периметру'});
  }
  if(r.clock>0||w.sites.land.work>0)return;
  r.warning=false;w.wave++;
  const activeFront=r.front==='east'&&area>=5?'east':'north';
  r.front=activeFront;
  const gPos=gateOf(w,activeFront);
  const count=3+Math.min(5,Math.floor(area/2))+(w.wave%3===0?1:0);
  const hasAlpha=area>=3&&w.wave%3===0;
  for(let i=0;i<count;i++){
   const side=[-.85,.85,0,-1.9,1.9,-2.8,2.8,0,-3.4][i]||0;
   const alpha=hasAlpha&&i===0,spines=!alpha&&(w.wave+i)%3===0;
   const kind=alpha?'alpha':spines?'spine':'bear';
   const pos=activeFront==='east'?
    {x:gPos.x+6.4+(i%3)*.85,y:gPos.y+side*1.55}:
    {x:side*1.76,y:gPos.y-6.4-(i%3)*.85};
   w.enemies.push({
    id:++r.serial,...pos,slot:side,front:activeFront,kind,
    size:alpha?1.16:spines?.88:.74+.08*(i%2),
    hp:(alpha?8:3)+Math.floor(area*.75)+(spines?1:0),
    pace:(alpha?.95:1.1)+(i%4)*.09
   });
  }
  emit('wave',{to:gPos,front:activeFront});
 }
 let pressure=0;
 for(const e of w.enemies){
  const gPos=gateOf(w,e.front||'north');
  const tx=e.front==='east'?gPos.x+1.42+.25*Math.abs(e.slot):e.slot;
  const ty=e.front==='east'?gPos.y+e.slot:gPos.y-1.42-.25*Math.abs(e.slot);
  const dist=Math.hypot(tx-e.x,ty-e.y);
  const q=Math.min(1,dt*e.pace/(dist||1));
  e.x+=(tx-e.x)*q;e.y+=(ty-e.y)*q;
  if(dist<.22)pressure+=e.kind==='alpha'?1.85:e.kind==='spine'?1.24:1;
 }
 r.hit=Math.max(0,r.hit-dt);r.guard=Math.max(0,r.guard-dt);r.eastGuard=Math.max(0,r.eastGuard-dt);
 function repel(damage,manual,targetFront){
  const gPos=gateOf(w,targetFront);
  const reach=(manual?4.9+gear*.28:5.6)+(internetCoverage(w)>=30?1.2:0);
  const e=closest(gPos,w.enemies,e=>e.hp>0&&(e.front||'north')===targetFront&&distance(e,gPos)<reach);
  if(!e)return false;
  e.hp-=damage;emit('fight',{from:manual?w.player:gPos,to:e,manual,front:targetFront});
  if(e.hp<=0){
   w.repelled++;
   if(manual)w.visit.defended++;
   const isAlpha=e.kind==='alpha';
   const n=(isAlpha?7:3)+Math.floor(levelOf(w,'smoke')/2)+(e.kind==='spine'?1:0);
   if(stallOpen(w,1)){
    const direct=manual?Math.min(n,townCapacity(w)-townBag(w.player)):0;
    if(direct){
     w.player.meat+=direct;w.stats.gathered+=direct;
     for(let k=0;k<direct;k++)emit('harvest',{from:{x:e.x,y:e.y,z:1.1},to:w.player,type:'meat'});
    }
    w.auto.buffer.meat=Math.min(storageOf(w),w.auto.buffer.meat+n-direct);
   }
   if(isAlpha){
    const bounty=24+area*16;
    g.accounts.earned+=bounty;
    if(levelOf(w,'bank')>0)w.bank.vault+=bounty;
    else w.stalls[stallOpen(w,1)?1:0].cash+=bounty;
    emit('townNotice',{text:'Вожак стаи повержен! Премия +'+bounty+' монет'});
   }
   emit('repel',e);
  }
  return true;
 }
 if(at&&r.hit<=0&&repel(2+gear*2,true,front))r.hit=.47/(1+gear*.085);
 if(watch&&r.guard<=0&&repel(Math.round((2+watch*2)*satBoost),false,'north'))r.guard=1.18/(1+watch*.2);
 if(outpost&&r.eastGuard<=0&&repel(Math.round((3+outpost*2)*satBoost),false,'east'))r.eastGuard=1.14/(1+outpost*.22);
 w.enemies=w.enemies.filter(e=>e.hp>0);
 w.gate=Math.max(0,w.gate-dt*pressure*(2.30+.24*area)/(1+.17*wall+.09*outpost));
 if(!w.enemies.length||w.gate<=0){
  if(w.gate<=0){
   r.broken++;r.repair=18;w.enemies=[];
   emit('townNotice',{text:'Прорыв периметра! Подойди к воротам для быстрого ремонта'});
  }else emit('townNotice',{text:'Периметр чист. Город под защитой'});
  r.clock=nextWave(w);r.interval=r.clock;
 }
}

function runLumberjack(w,unit,jobKey,tier,speedBase,dt,emit,cap,eff,avoidTree=-1){
 let tree=w.trees[unit.tree];
 if(!tree||tree.local||tree.regrow>0||tree.id===avoidTree){
  tree=closest(unit,w.trees,t=>!t.local&&t.regrow<=0&&t.id!==avoidTree);
  if(tree)unit.tree=tree.id;
 }
 const roadBoost=1+levelOf(w,'highway')*.08;
 if(tree&&walk(w,unit,tree,(speedBase+tier*.45)*roadBoost*Math.min(1.65,Math.sqrt(eff)),dt)){
  w.work[jobKey]+=dt*eff;
  if(w.work[jobKey]>=1.40/(1+.35*tier)){
   w.work[jobKey]=0;tree.hp--;
   const pieces=Math.min(cap-w.auto.buffer.wood,1+(tree.hp===0?Math.floor((levelOf(w,'mill')+1)/2):0));
   w.auto.buffer.wood+=pieces;w.auto.processed+=pieces;
   emit('harvest',{from:tree,to:sourceOf('wood'),type:'wood'});fell(w,tree,emit);
  }
 }else if(!tree)walk(w,unit,accessOf(specs.lodge),2.4,dt);
}

function produce(w,dt,emit){
 if(w.raid.repair>0)return;
 const f=w.work,a=w.auto,b=a.buffer,cap=storageOf(w),eff=productivityOf(w);
 a.clock+=dt;
 const mine=levelOf(w,'mine'),smoke=levelOf(w,'smoke'),camp=levelOf(w,'camp');
 const carp=levelOf(w,'carpentry'),prov=levelOf(w,'provisions'),found=levelOf(w,'foundry'),farm=levelOf(w,'cityfarm');
 if(mine&&b.gold<cap){
  f.mine+=dt;
  const interval=minePeriod(mine,eff);
  if(f.mine>=interval){
   f.mine-=interval;
   const amt=Math.min(cap-b.gold,1+(mine>=6?1:0));
   b.gold+=amt;emit('deliver',{from:specs.mine,to:sourceOf('gold'),type:'gold',count:amt});
  }
 }
 if(smoke&&b.meat<cap){
  f.smoke+=dt;
  const interval=smokePeriod(smoke,levelOf(w,'herd'),eff);
  if(f.smoke>=interval){
   f.smoke-=interval;
   const amount=Math.min(cap-b.meat,1+Math.floor(levelOf(w,'herd')/2));
   b.meat+=amount;emit('deliver',{from:specs.smoke,to:sourceOf('meat'),type:'meat',count:amount});
  }
 }
 if(camp&&b.wood<cap){
  f.camp+=dt*eff;
  if(f.camp>=10.5/(1+.38*camp)){
   f.camp=0;b.wood+=Math.min(4+camp,cap-b.wood);
   emit('process',{from:specs.camp,to:sourceOf('wood')});
  }
 }
 if(carp&&b.plank<cap){
  const hasRaw=b.wood>=2;
  f.carpentry+=dt*(hasRaw?1:.60);
  const interval=craftPeriod(6.0,carp,eff);
  if(f.carpentry>=interval){
   f.carpentry-=interval;
   if(hasRaw)b.wood-=1;
   const out=Math.min(cap-b.plank,1+Math.floor(carp/4));
   b.plank+=out;emit('deliver',{from:specs.carpentry,to:sourceOf('plank'),type:'plank',count:out});
  }
 }
 if(prov&&b.feast<cap){
  const hasRaw=b.meat>=2;
  f.provisions+=dt*(hasRaw?1:.60);
  const interval=craftPeriod(6.8,prov,eff);
  if(f.provisions>=interval){
   f.provisions-=interval;
   if(hasRaw)b.meat-=1;
   const out=Math.min(cap-b.feast,1+Math.floor(prov/4));
   b.feast+=out;emit('deliver',{from:specs.provisions,to:sourceOf('feast'),type:'feast',count:out});
  }
 }
 if(found&&b.tools<cap){
  const hasRaw=b.gold>=2;
  f.foundry+=dt*(hasRaw?1:.58);
  const interval=craftPeriod(7.4,found,eff);
  if(f.foundry>=interval){
   f.foundry-=interval;
   if(hasRaw){b.gold-=1;if(b.wood>=3)b.wood-=1}
   const out=Math.min(cap-b.tools,1+Math.floor(found/5));
   b.tools+=out;emit('deliver',{from:specs.foundry,to:sourceOf('tools'),type:'tools',count:out});
  }
 }
 // Green Eco City-Farms produce fresh hydroponic greens year-round (immune to blizzards!).
 if(farm&&(b.greens||0)<cap){
  f.cityfarm=(f.cityfarm||0)+dt;
  const interval=craftPeriod(5.2,farm,eff);
  if(f.cityfarm>=interval){
   f.cityfarm-=interval;
   const out=Math.min(cap-(b.greens||0),1+Math.floor(farm/3));
   b.greens=(b.greens||0)+out;
   emit('deliver',{from:specs.cityfarm,to:sourceOf('greens'),type:'greens',count:out});
  }
 }
 const cutters=cutterCount(w),lodge=levelOf(w,'lodge');
 if(cutters>=1&&b.wood<cap)runLumberjack(w,a.cutter,'cutter',lodge,2.35,dt,emit,cap,eff,-1);
 if(cutters>=2&&b.wood<cap)runLumberjack(w,a.cutter2,'cutter2',Math.max(2,lodge),2.5,dt,emit,cap,eff,a.cutter.tree);
}

export function reserveOf(w){
 const maxCost=Math.max(180,...townProjects(w).filter(q=>q.active).map(q=>q.cost));
 const mult=1.6+.12*levelOf(w,'mint')+.15*levelOf(w,'exchange');
 return Math.ceil(mult*maxCost);
}

function stepHauler(w,h,speed,carry,cap,dt,emit,claimed){
 const b=w.auto.buffer;
 if(!h.load){
  for(let n=0;n<TOWN_GOODS.length;n++){
   const i=(h.slot+n)%TOWN_GOODS.length,k=TOWN_GOODS[i],s=w.stalls[i];
   if(!stallOpen(w,i)||(b[k]||0)<=0||s.stock>=cap)continue;
   if(claimed.has(i)&&b[k]<carry)continue;
   claimed.add(i);
   h.slot=i;h.type=k;
   if(walk(w,h,sourceOf(k),speed,dt)){
    h.load=Math.min(carry,b[k],cap-s.stock);b[k]-=h.load;
    h.boards=k==='wood'&&levelOf(w,'mill')>0?h.load:0;
   }
   return;
  }
 }else{
  const s=w.stalls[h.slot];
  if(walk(w,h,deliveryArea(s),speed,dt)){
   addStock(w,s,h.load,h,emit);
   h.load=0;h.boards=0;h.slot=(h.slot+1)%TOWN_GOODS.length;
  }
 }
}

function stepCourier(g,w,courier,speed,carry,dt,emit,claimedStalls){
 const hasBank=levelOf(w,'bank')>0;
 const homeHub=hasBank?accessOf(specs.bank):accessOf(specs.treasury);
 const hubSpec=hasBank?specs.bank:specs.treasury;
 if(courier.load){
  if(walk(w,courier,homeHub,speed,dt)){
   const amount=courier.load;courier.load=0;w.auto.income+=amount;w.stats.collected+=amount;
   if(hasBank){
    w.bank.vault+=amount;
   }else{
    g.money+=amount;
   }
   emit('cashFlight',{from:{x:courier.x,y:courier.y,z:1.05},to:{x:hubSpec.x,y:hubSpec.y,z:1.35},amount:Math.min(10,amount),kind:'collector',duration:.36});
   emit('wallet',{amount,worker:true,toBank:hasBank,from:courier,to:hubSpec});
  }
  return -1;
 }
 const minAge=hasBank?1.2:2.4;
 const candidates=w.stalls
  .map((s,idx)=>({s,idx}))
  .filter(o=>stallOpen(w,o.idx)&&o.s.cashAge>=minAge&&o.s.cash>0&&!claimedStalls.has(o.idx))
  .sort((a,b)=>b.s.cash-a.s.cash||b.s.cashAge-a.s.cashAge);
 const pick=candidates[0];
 if(!pick)return -1;
 claimedStalls.add(pick.idx);
 if(walk(w,courier,cashAccess(pick.s),speed,dt)&&pick.s.cash){
  deliverCash(g,w,pick.s,Math.min(pick.s.cash,carry),emit,courier);
  pick.s.cashAge=0;
 }
 return pick.idx;
}

function transport(g,w,dt,emit){
 const a=w.auto,cap=shelfOf(w),depot=levelOf(w,'depot'),road=levelOf(w,'highway'),pass=levelOf(w,'pass'),eff=productivityOf(w);
 const roadMult=1+road*.14+pass*.16;
 const hCount=haulerCount(w);
 if(hCount>0){
  const speed=(3.35+.54*depot)*roadMult*Math.min(1.6,Math.sqrt(eff));
  const carry=6+depot*4+road*2;
  const claimed=new Set();
  const list=[a.hauler,a.hauler2,a.hauler3];
  for(let i=0;i<hCount;i++)stepHauler(w,list[i],speed,carry,cap,dt,emit,claimed);
 }
 const cCount=collectorCount(w);
 if(!cCount)return;
 const bankLvl=levelOf(w,'bank'),trLvl=levelOf(w,'treasury');
 const speed=(3.65+.38*(bankLvl+trLvl))*roadMult*Math.min(1.6,Math.sqrt(eff));
 const carry=65+65*trLvl+85*bankLvl;
 const claimedStalls=new Set();
 const couriers=[a.collector,a.collector2,a.collector3,a.collector4];
 for(let i=0;i<cCount;i++)stepCourier(g,w,couriers[i],speed,carry,dt,emit,claimedStalls);
}

export function stepTown(g,dt,input={x:0,y:0},emit=()=>{}){
 const w=world(g),p=w.player;
 dt=clamp(dt,0,.05);if(!dt)return;
 const norm=Math.max(1,Math.hypot(input.x,input.y)),len=speedOf(w)*dt/norm;
 if(g.introPending){if(Math.hypot(input.x,input.y)<=.1)return;g.introPending=false}
 w.elapsed+=dt;p.x+=input.x*len;p.y+=input.y*len;limit(w,p);
 for(const t of w.trees)if(!t.local&&t.regrow>0){
  t.regrow=Math.max(0,t.regrow-dt);
  if(!t.regrow)t.hp=t.yield;
 }
 updateWeatherAndWellbeing(g,w,dt,emit);
 updateBankAndAutoscale(g,w,dt,emit);
 updateAI(g,w,dt,emit);
 updateSpaceport(g,w,dt,emit);
 updateDemand(g,w,dt,emit);
 updateExpedition(g,w,dt,emit);
 defend(g,w,dt,emit);harvest(w,dt,emit);
 produce(w,dt,emit);stockTake(w,dt,emit);trade(g,w,dt,emit);
 transferAtMarket(g,w,dt,emit);transport(g,w,dt,emit);construction(g,w,dt,emit);
}

const mainOrder=[
 'home','mill','land','lodge','depot','smoke','wall','workshop',
 'bank','mine','warehouse','market','gear','treasury','highway','watch','carpentry','camp',
 'tavern','hearth','provisions','outpost','herd','cityfarm','foundry','mint',
 'pass','exchange','port','aicenter','beacon','spaceport','satcom','voyage'
];

export function recommend(g,w=world(g)){
 const active=townProjects(w).filter(q=>q.active&&!q.site.latch&&!q.site.work);
 const chosen=active.find(q=>q.id===w.aim);
 if(chosen)return chosen;
 const funds=availableFunds(g);
 const started=active.filter(q=>q.site.paid>0).sort((a,b)=>b.site.paid/b.cost-a.site.paid/a.cost);
 const area=landOf(w);
 const first=mainOrder.map(id=>active.find(q=>q.id===id&&!q.site.tier)).filter(Boolean);
 const needed=townProjects(w).find(p=>p.id==='land')?.needs||[];
 const blockers=needed.map(([id])=>active.find(q=>q.id===id)).filter(Boolean);
 let list=[...first,...blockers];
 if(area===0&&!levelOf(w,'land')&&active.some(q=>q.id==='land'))list=[active.find(q=>q.id==='land'),...list];
 if(area>0&&w.raid.broken&&levelOf(w,'wall')<area)list.unshift(...active.filter(q=>q.id==='wall'));
 if(w.weather?.active&&!levelOf(w,'hearth')&&active.some(q=>q.id==='hearth'))list.unshift(active.find(q=>q.id==='hearth'));
 const other=active.filter(q=>q.id!=='voyage').sort((a,b)=>a.remaining-b.remaining);
 return started.find(q=>q.remaining<=funds)||list.find(q=>q.remaining<=funds)||other.find(q=>q.remaining<=funds)
  ||started.find(q=>q.site.paid/q.cost>=.25)||list[0]||other[0]||active[0];
}

export function townGoal(g){
 const w=world(g),p=w.player,f=w.work,a=w.auto,m=townBag(p),funds=availableFunds(g);
 const give=(text,target,kind)=>({text,target,kind});
 const danger=threat(w);
 const activeFront=w.raid.front==='east'&&landOf(w)>=5?'east':'north';
 const guard=guardPoint(w,activeFront);
 const frontProtected=activeFront==='east'?levelOf(w,'outpost')>=2:levelOf(w,'watch')>=2;
 const attack=danger==='wave'||danger==='warning'&&w.raid.clock<7;
 const q=townProjects(w).find(q=>q.site.work>0);
 if(q&&distance(p,q.access)<1.6)return give(q.name+' · идёт стройка',q.access,'build');
 if(f.focus&&funds){
  const now=projectById(w,f.focus);
  if(now?.active)return give(now.name+' · внесено '+now.site.paid+' из '+now.cost,now.access,'build');
 }
 const chosen=recommend(g,w);
 if(danger==='repair')return give('Ремонт рубежа · '+Math.ceil(w.raid.repair/(distance(p,guard)<2.25+levelOf(w,'gear')*.24?4:1))+' с',guard,'raid');
 if(attack&&(!frontProtected||w.gate<townGateMax(w)*.68||distance(p,guard)<4)){
  const where=activeFront==='east'?'Восточного редута':'ворот';
  return give(danger==='wave'?(distance(p,guard)<2.25+levelOf(w,'gear')*.24?'Держи оборону у '+where:'Стая у '+where+' · защити город'):'К рубежу · стая через '+Math.ceil(w.raid.clock)+' с',guard,'raid');
 }
 if(w.aim&&chosen?.id===w.aim)return give(chosen.name+' · '+chosen.remaining,chosen.access,'build');
 const hand=w.stalls.find((s,i)=>stallOpen(w,i)&&p[s.type]>0);
 const installment=chosen&&chosen.cost>=350&&funds>=Math.max(45,Math.ceil(chosen.cost*.25));
 if(chosen&&(funds>=chosen.remaining||installment)&&(levelOf(w,'treasury')||levelOf(w,'bank'))){
  const title=chosen.id==='voyage'?'Арктическая миссия №'+(chosen.site.tier+1):chosen.name;
  return give(title+' · '+chosen.remaining,chosen.access,'build');
 }
 if(hand&&(m>=townCapacity(w)||atDelivery(hand,p)||m>=4&&!w.visit.wild||m>=6||!w.trees.some(t=>!t.regrow&&near(p,t,1.27))&&
    !TOWN_GOODS.some((k,i)=>stallOpen(w,i)&&a.buffer[k]&&near(p,sourceOf(k),.95)))){
  return give('Отнеси '+GOOD_LABELS[hand.type]+' на пунктир',deliveryArea(hand),'deliver');
 }
 if(chosen&&funds>=chosen.remaining&&(!m||w.aim)){
  const name=chosen.id==='land'?'Расширь город':chosen.name+(chosen.site.tier?' · ур. '+(chosen.site.tier+1):'');
  return give(name+' · '+chosen.remaining,chosen.access,'build');
 }
 const openStalls=w.stalls.filter((_,i)=>stallOpen(w,i));
 const till=closest(p,openStalls.map(s=>({...cashAccess(s),s})),q=>q.s.cash>0);
 if(till&&(m===0||till.s.cash+funds>=chosen?.remaining)&&(collectorCount(w)===0||till.s.cash>=18||distance(till,p)<2.2))
  return give('Забери '+till.s.cash+' в золотом круге',point(till.x,till.y),'cash');
 if(hand&&m>=4)return give('Неси товар к прилавку',deliveryArea(hand),'deliver');
 if(installment)return give(chosen.name+' · взнос '+funds,chosen.access,'build');
 if(w.stalls[0].stock&&!levelOf(w,'home')&&!funds)return give('Принимай выручку у кассы',cashAccess(w.stalls[0]),'cash');
 const contractType=w.demand?.contract?.type;
 const available=TOWN_GOODS.map((k,i)=>({...sourceOf(k),k,i}))
  .filter(s=>stallOpen(w,s.i)&&(a.buffer[s.k]||0)>0)
  .sort((s,t)=>{
   const bT=(t.k===contractType?1.6:1)*a.buffer[t.k]*priceOf(w,t.k)/(distance(t,p)+3);
   const bS=(s.k===contractType?1.6:1)*a.buffer[s.k]*priceOf(w,s.k)/(distance(s,p)+3);
   return bT-bS;
  });
 if(available.length&&(available[0].i||a.buffer.wood>=3||near(p,available[0],1.5))){
  const s=available[0];return give('Забери '+GOOD_LABELS[s.k]+' · '+a.buffer[s.k],s,'supply');
 }
 const nearest=closest(p,w.trees,t=>!t.regrow&&t.local)||closest(p,w.trees,t=>!t.regrow);
 if(nearest)return give(nearest.local?'Наруби дров у ели':nearest.x<-region(w)[1]?'За мост · в дальний лес':'Древесина в дальней роще',nearest,'tree');
 if(hand)return give('Неси товар к прилавку',deliveryArea(hand),'deliver');
 const tree=w.trees.filter(t=>!t.local).sort((a,b)=>a.regrow-b.regrow)[0];
 return give('Лес подрастёт через '+Math.ceil(tree.regrow)+' с',tree,'tree');
}

function migrateLegacyTown(g){
 const w=g.worlds?.[1];
 const fail=()=>{throw new Error('Не удалось прочитать сохранение города')};
 if(!w||w.town!==true||!w.sites||!w.auto||!Array.isArray(w.stalls))fail();
 const fresh=newTown(),fw=world(fresh);
 fresh.money=g.money;fresh.sound=g.sound;fresh.introPending=g.introPending;fresh.totalSales=g.totalSales;
 fresh.accounts={...g.accounts};
 fw.elapsed=w.elapsed;fw.revision=(w.revision||1)+1;fw.firstLog=w.firstLog;fw.aim=SITES.some(s=>s.id===w.aim)?w.aim:'';
 fw.sold=w.sold;fw.wave=w.wave;fw.repelled=w.repelled;
 for(const k of TOWN_GOODS)fw.player[k]=w.player?.[k]||0;
 fw.player.x=w.player.x;fw.player.y=w.player.y;
 fw.upkeep.paid=w.upkeep?.paid||0;
 for(const [id,oldSite] of Object.entries(w.sites)){
  if(!fw.sites[id])continue;
  const spec=specs[id];
  const tier=spec.id==='voyage'?oldSite.tier:Math.min(oldSite.tier,spec.prices.length);
  const maxed=spec.id!=='voyage'&&tier>=spec.prices.length;
  const nextCost=maxed?0:spec.id==='voyage'?voyageCost(tier):spec.prices[tier];
  const expected=expectedSpend(spec,tier);
  const diff=(oldSite.invested||0)-expected;
  const oldPaid=Math.max(0,Math.floor(oldSite.paid||0));
  const oldWork=Math.min(workSeconds,Math.max(0,oldSite.work||0));
  let newPaid=oldPaid,newWork=0;
  if(maxed){newPaid=0;newWork=0;}
  else if(oldWork>0||(nextCost>0&&oldPaid>=nextCost)){newPaid=nextCost;newWork=oldWork>0?oldWork:workSeconds;}
  const pDiff=oldPaid-newPaid;
  if(pDiff>0){fresh.money+=pDiff;fresh.accounts.spent-=pDiff;}
  else if(pDiff<0){fresh.accounts.earned+=-pDiff;fresh.accounts.spent+=-pDiff;}
  fw.sites[id]={tier,paid:newPaid,work:newWork,latch:!!oldSite.latch,invested:expected};
  if(diff>0)fw.upkeep.paid+=diff;
  else if(diff<0){fresh.accounts.earned+=-diff;fresh.accounts.spent+=-diff;}
 }
 if(w.wellbeing){
  fw.wellbeing.warmth=clamp(w.wellbeing.warmth??.55,0,1);
  fw.wellbeing.morale=clamp(w.wellbeing.morale??.55,0,1);
  fw.wellbeing.bonus=clamp(w.wellbeing.bonus??0,0,1);
  fw.wellbeing.fed=Math.max(0,Math.floor(w.wellbeing.fed||0));
  fw.wellbeing.heated=Math.max(0,Math.floor(w.wellbeing.heated||0));
 }
 if(w.expedition&&typeof w.expedition.active==='boolean'){
  fw.expedition={
   active:w.expedition.active,
   left:Math.max(0,Number(w.expedition.left)||0),
   total:Math.max(1,Number(w.expedition.total)||28),
   bounty:Math.max(0,Math.floor(w.expedition.bounty||0)),
   completed:Math.max(0,Math.floor(w.expedition.completed||0))
  };
 }
 fw.trees=generateTrees(landOf(fw));
 for(const oldTree of w.trees||[]){
  const match=fw.trees.find(t=>Math.hypot(t.x-oldTree.x,t.y-oldTree.y)<.6);
  if(match){match.hp=Math.min(match.yield,Math.max(0,oldTree.hp||0));match.regrow=oldTree.hp>0?0:Math.max(1,oldTree.regrow||120);}
 }
 growBoundary(fw);
 for(let i=0;i<Math.min(w.stalls.length,TOWN_GOODS.length);i++){
  Object.assign(fw.stalls[i],w.stalls[i],{x:STALL_X[i],y:3.03,type:TOWN_GOODS[i],cashOffset:point(1.84,-.28)});
 }
 fw.unlocked=openStallCount(fw);
 for(const k of TOWN_GOODS)fw.auto.buffer[k]=w.auto.buffer?.[k]||0;
 Object.assign(fw.auto.hauler,w.auto.hauler);
 if(w.auto.hauler2)Object.assign(fw.auto.hauler2,w.auto.hauler2);
 if(w.auto.hauler3)Object.assign(fw.auto.hauler3,w.auto.hauler3);
 Object.assign(fw.auto.cutter,w.auto.cutter,{tree:0});
 if(w.auto.cutter2)Object.assign(fw.auto.cutter2,w.auto.cutter2,{tree:0});
 Object.assign(fw.auto.collector,w.auto.collector);
 if(w.auto.collector2)Object.assign(fw.auto.collector2,w.auto.collector2);
 fw.auto.income=w.auto.income||0;fw.auto.processed=w.auto.processed||0;fw.auto.clock=w.auto.clock||0;
 for(const [role,id] of Object.entries({cutter:'lodge',hauler:'depot',seller:'market',collector:'treasury',processor:'mill',warehouse:'warehouse'}))
  fw.auto.staff[role]=levelOf(fw,id);
 if(levelOf(fw,'bank')&&!fw.auto.staff.collector)fw.auto.staff.collector=1;
 fresh.upgrades.tool=levelOf(fw,'workshop');fresh.upgrades.bag=levelOf(fw,'home');
 fw.gate=Math.min(townGateMax(fw),Math.max(0,w.gate||townGateMax(fw)));
 limit(fw,fw.player);
 fw.mapLayout={name:region(fw)[0],gate:gateOf(fw,'north'),eastGate:gateOf(fw,'east'),forest:point(-3.45,-2.9),mine:sourceOf('gold')};
 fw.feedback={...w.feedback};fw.visit={...w.visit};fw.stats={...w.stats};
 return fresh;
}

export function restoreTown(raw){
 const parsed=JSON.parse(raw);
 const fail=()=>{throw new Error('Не удалось прочитать сохранение города')};
 if(!parsed||typeof parsed!=='object')fail();
 const g=(parsed.version===4||parsed.version===5)?migrateLegacyTown(parsed):parsed;
 const w=g?.worlds?.[1];
 const count=(n,max=1e12)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
 const finite=(n,limit=1e12)=>Number.isFinite(n)&&Math.abs(n)<=limit;
 const pos=p=>p&&finite(p.x,180)&&finite(p.y,180);
 if(w?.town!==true||g.version!==6||g.level!==1||Object.keys(g.worlds).length!==1||!w.sites||!w.auto||!w.work||!w.raid||!g.upgrades||!g.accounts||!w.visit||!w.stats||!w.feedback||!w.timers||!w.wellbeing||!w.upkeep||!w.weather||!w.demand||!w.expedition||!w.bank||!w.ai||!w.autoscale||!w.space)fail();
 if(!count(g.money)||!count(g.accounts.earned)||!count(g.accounts.spent)||!count(w.revision)||!finite(w.elapsed)||!pos(w.player)
  ||!count(w.unlocked,TOWN_GOODS.length)||w.unlocked<1||!finite(w.gate,3000)||TOWN_GOODS.some(t=>!count(w.player[t],500)))fail();
 if(!count(w.bank.vault)||!count(w.bank.loaned)||!count(w.bank.overdue)||!['safe','balanced','growth'].includes(w.bank.policy))fail();
 if(!count(w.autoscale.branches,200)||!count(w.space.rockets,1e6)||!count(w.space.satellites,1e6)||!['idle','launch','landing'].includes(w.space.phase))fail();
 if(typeof g.sound!=='boolean'||typeof g.introPending!=='boolean'||typeof w.firstLog!=='boolean'||
    g.accounts.opening!==0||w.level!==1||w.elapsed<0||!count(w.sold)||!count(w.wave)||!count(w.repelled)||w.gate<0||
    !w.helper||!pos(w.helper)||!Array.isArray(w.drops)||w.drops.length||typeof w.raid.warning!=='boolean')fail();
 const numeric=(obj,list,limit=1e12)=>{for(const k of list.split(' '))if(!finite(obj[k],limit))fail()};
 numeric(w.work,'chop put stock mine smoke camp carpentry provisions foundry cityfarm cutter cutter2 time send collector');
 numeric(w.raid,'clock repair guard eastGuard hit interval serial broken');
 numeric(w.weather,'clock left count');
 numeric(w.wellbeing,'warmth morale bonus shiftClock fed heated');
 numeric(w.upkeep,'paid shifts lastWage woodUsed foodUsed');
 numeric(w.bank,'clock interestEarned repaidTotal loansIssued lastInterest');
 numeric(w.ai,'droneClock autoClock autoBuilds droneTrips');
 numeric(w.autoscale,'progress dividends');
 numeric(w.space,'prep timer payouts');
 numeric(w.feedback,'deliveries orders');numeric(w.visit,'local wild defended');
 numeric(w.timers,'harvest');numeric(w.stats,'collected invested gathered delivered');
 numeric(w.auto,'clock processed income');numeric(g.upgrades,'bag speed tool helper');
 if(!count(w.upkeep.paid)||!count(w.upkeep.shifts)||!count(w.raid.serial)||!count(w.raid.broken)||
    w.raid.repair<0||w.raid.repair>18||w.raid.clock<0||w.raid.clock>80||w.raid.interval>80||
    !['north','east'].includes(w.raid.front)||typeof w.weather.active!=='boolean'||typeof w.weather.warning!=='boolean'||
    !count(w.feedback.orders)||!count(w.feedback.deliveries)||!(w.work.focus===''||SITES.some(s=>s.id===w.work.focus)))fail();
 for(const s of SITES){
  const site=w.sites[s.id];
  if(!site||!count(site.tier,s.id==='voyage'?1e8:s.prices.length)||!count(site.invested)||!count(site.paid)||!finite(site.work,workSeconds)||site.work<0||typeof site.latch!=='boolean')fail();
  if(parsed.version===6&&site.invested!==expectedSpend(s,site.tier))fail();
  if(parsed.version===6&&site.tier){
   const need={...s.needs};
   if(s.id==='land')Object.assign(need,roads[site.tier-1]);
   if(upgrades.includes(s.id)&&site.tier>1){
    const baseLand=s.needs.land||0,prev=site.tier-1;
    need.land=Math.min(REGIONS.length-1,Math.max(baseLand,baseLand?baseLand+Math.max(0,prev-2):prev));
   }
   if(Object.entries(need).some(([id,n])=>levelOf(w,id)<n))fail();
  }
 }
 if(Object.keys(w.sites).length!==SITES.length||w.unlocked!==openStallCount(w))fail();
 if(townBag(w.player)>townCapacity(w)||w.gate>townGateMax(w)+1e-6||w.timers.harvest<0)fail();
 const b=townBounds(w),within=o=>o.x>=b.left-.001&&o.x<=b.right+.001&&o.y>=b.top-.001&&o.y<=b.bottom+.001;
 if(!within(w.player))fail();
 const plan=treePlan.filter(t=>t.tier<=landOf(w));
 if(!Array.isArray(w.trees)||w.trees.length!==plan.length||!Array.isArray(w.stalls)||w.stalls.length!==TOWN_GOODS.length||!Array.isArray(w.enemies)||w.enemies.length>14)fail();
 for(const [i,tr]of w.trees.entries()){
  const t=plan[i];if(!tr||tr.id!==i||!count(tr.hp,t.yield)||!finite(tr.regrow,1e8)||tr.regrow<0||!finite(tr.cutAt)||(!tr.hp&&!tr.regrow)||(tr.hp>0&&tr.regrow!==0))fail();
  w.trees[i]={...t,hp:tr.hp,regrow:tr.regrow,cycle:tr.regrow?92+t.id%7*8:0,cutAt:tr.cutAt};
 }
 growBoundary(w);
 const a=w.auto;
 a.hauler2??={x:-10.9,y:-5.94,slot:1,load:0,boards:0,type:'meat'};
 a.hauler3??={x:-12.5,y:-5.94,slot:3,load:0,boards:0,type:'plank'};
 a.cutter2??={x:-16.6,y:-9.89,tree:0};
 a.collector2??={x:8.4,y:-11.49,load:0};
 a.collector3??={x:-3.8,y:-11.49,load:0};
 a.collector4??={x:-3.1,y:-11.49,load:0};
 for(const o of [a.cutter,a.cutter2,a.hauler,a.hauler2,a.hauler3,a.collector,a.collector2,a.collector3,a.collector4,...w.enemies])if(!pos(o))fail();
 if(!a.staff||!a.buffer||!Array.isArray(w.work.trade)||w.work.trade.length!==TOWN_GOODS.length||!count(a.cutter.tree,w.trees.length-1)||
  !count(a.cutter2.tree,w.trees.length-1)||![a.hauler,a.hauler2,a.hauler3].every(h=>count(h.slot,TOWN_GOODS.length-1)&&TOWN_GOODS.includes(h.type)&&count(h.load,200)&&count(h.boards,200))||
  ![a.collector,a.collector2,a.collector3,a.collector4].every(c=>count(c.load,1e9))||!count(g.totalSales))fail();
 const expectedCollectorStaff=levelOf(w,'treasury')||(levelOf(w,'bank')?1:0);
 if(a.staff.cutter!==levelOf(w,'lodge')||a.staff.hauler!==levelOf(w,'depot')||a.staff.seller!==levelOf(w,'market')||
    a.staff.collector!==expectedCollectorStaff||a.staff.processor!==levelOf(w,'mill')||a.staff.warehouse!==levelOf(w,'warehouse'))fail();
 if(g.upgrades.tool!==levelOf(w,'workshop')||g.upgrades.bag!==levelOf(w,'home')||g.upgrades.speed||g.upgrades.helper||w.sold!==g.totalSales)fail();
 for(const [i,s]of w.stalls.entries()){
  if(!pos(s)||s.type!==TOWN_GOODS[i]||!pos(s.cashOffset)||!count(a.buffer[s.type])||!count(s.cash)||!count(s.stock)||!count(s.served)||
    !count(s.order,64)||s.order<1||!count(s.orderSize,64)||s.orderSize<s.order||!count(s.sales)||!finite(s.wait)||!finite(s.anim)||!finite(s.cashAge)||
    s.x!==STALL_X[i]||s.y!==3.03||s.cashOffset.x!==1.84||s.cashOffset.y!==-0.28||a.buffer[s.type]>storageOf(w)||
    s.cash>tillLimit(w)+10000||s.order>s.orderSize)fail();
 }
 for(const o of w.enemies)if(!count(o.id)||!finite(o.hp,400)||!finite(o.pace,10)||!finite(o.slot,10)||!finite(o.size,3)||
  !['bear','spine','alpha'].includes(o.kind)||!['north','east'].includes(o.front||'north')||o.hp<=0||o.id>w.raid.serial)fail();
 const ledger=townLedger(g);
 if(ledger.error!==0||ledger.drift!==0)fail();
 w.mapLayout={name:region(w)[0],gate:gateOf(w,'north'),eastGate:gateOf(w,'east'),forest:point(-3.45,-2.9),mine:sourceOf('gold')};
 return g;
}
