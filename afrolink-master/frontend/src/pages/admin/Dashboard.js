import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';

import { T as _T } from '../../styles/designTokens';

/* ─── Design tokens (admin-specific overrides) ───────────────── */
const T = { ..._T, brand: '#C4622D', brandLight: '#F5E6D8', brandDark: '#9B3E15', sidebarBg: '#2A1206', sidebarAct: '#5C2410' };

/* ─── Global CSS ─────────────────────────────────────────────── */
const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap');
  @import url('https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css');
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Poppins', sans-serif; }
  ::-webkit-scrollbar { width: 5px; height: 5px; }
  ::-webkit-scrollbar-track { background: ${T.sand}; }
  ::-webkit-scrollbar-thumb { background: ${T.border}; border-radius: 3px; }

  /* ── Layout shell ── */
  .adm-shell  { display: flex; height: 100vh; background: ${T.sand}; overflow: hidden; font-family: ${T.font}; position: relative; }
  .adm-main   { flex: 1; display: flex; flex-direction: column; overflow: hidden; min-width: 0; }
  .adm-content{ flex: 1; overflow-y: auto; padding: 24px 28px; display: flex; flex-direction: column; gap: 20px; }

  /* ── Sidebar ── */
  .adm-sidebar {
    width: 228px; flex-shrink: 0; background: ${T.sidebarBg};
    display: flex; flex-direction: column;
    transition: transform 0.28s cubic-bezier(.4,0,.2,1);
    z-index: 200;
  }
  .adm-overlay {
    display: none; position: fixed; inset: 0;
    background: rgba(0,0,0,0.45); z-index: 199;
  }
  .adm-overlay.open { display: block; }

  /* ── Topbar ── */
  .adm-topbar {
    display: flex; align-items: center; justify-content: space-between;
    padding: 0 24px; height: 60px; background: #fff;
    border-bottom: 1px solid ${T.border}; flex-shrink: 0; gap: 12px;
  }
  .adm-topbar-search { display: flex; }
  .adm-topbar-avatar-label { display: inline; }
  .adm-hamburger { display: none; }

  /* ── Responsive grids ── */
  .grid-4 { display: grid; grid-template-columns: repeat(4,1fr); gap: 16px; }
  .grid-3 { display: grid; grid-template-columns: repeat(3,1fr); gap: 16px; }
  .grid-2 { display: grid; grid-template-columns: 1fr 1fr;       gap: 20px; }
  .grid-2-settings { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
  .grid-security { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

  /* ── Table scroll wrapper ── */
  .tbl-scroll { overflow-x: auto; -webkit-overflow-scrolling: touch; }
  .tbl-scroll table { min-width: 600px; width: 100%; border-collapse: collapse; }

  /* ── Section header action wrap ── */
  .sh-action { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }

  /* ── Filter pills scroll on narrow ── */
  .pill-scroll { display: flex; gap: 6px; flex-wrap: wrap; }

  /* ── Card ── */
  .adm-card { background: #fff; border-radius: 14px; border: 1px solid ${T.border}; overflow: hidden; }

  /* ── Stat hover ── */
  .stat-hover { transition: transform 0.15s, box-shadow 0.15s; cursor: default; }
  .stat-hover:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(0,0,0,0.08); }

  /* ─────────── TABLET  ≤ 1024px ─────────── */
  @media (max-width: 1024px) {
    .grid-4 { grid-template-columns: repeat(2,1fr); }
    .grid-2 { grid-template-columns: 1fr; }
    .grid-2-settings { grid-template-columns: 1fr; }
    .adm-content { padding: 20px; }
    .adm-topbar  { padding: 0 20px; }
    .adm-topbar-search { display: none; }
  }

  /* ─────────── MOBILE  ≤ 700px ─────────── */
  @media (max-width: 700px) {
    .adm-sidebar {
      position: fixed; top: 0; left: 0; bottom: 0;
      transform: translateX(-100%);
    }
    .adm-sidebar.open { transform: translateX(0); }
    .adm-hamburger { display: flex; }
    .adm-topbar-avatar-label { display: none; }
    .adm-content { padding: 16px; gap: 16px; }
    .adm-topbar  { padding: 0 16px; height: 56px; }
    .grid-4 { grid-template-columns: repeat(2,1fr); gap: 12px; }
    .grid-3 { grid-template-columns: repeat(2,1fr); gap: 12px; }
    .grid-2 { grid-template-columns: 1fr; gap: 16px; }
    .grid-security { grid-template-columns: 1fr; }
    .pill-scroll { flex-wrap: nowrap; overflow-x: auto; padding-bottom: 4px; }
    .pill-scroll::-webkit-scrollbar { height: 3px; }
    .sh-action { gap: 6px; }
  }

  /* ─────────── SMALL MOBILE ≤ 420px ─────────── */
  @media (max-width: 420px) {
    .grid-4 { grid-template-columns: 1fr 1fr; }
    .grid-3 { grid-template-columns: 1fr; }
  }
`;

/* ─── Atoms ──────────────────────────────────────────────────── */
function Badge({ type, children }) {
  const map = {
    active:{bg:T.greenBg,color:T.green}, approved:{bg:T.greenBg,color:T.green},
    delivered:{bg:T.greenBg,color:T.green}, paid:{bg:T.greenBg,color:T.green},
    pending:{bg:T.yellowBg,color:T.yellow}, preparing:{bg:T.yellowBg,color:T.yellow},
    review:{bg:T.brandLight,color:T.brand}, shipped:{bg:T.blueBg,color:T.blue},
    confirmed:{bg:T.blueBg,color:T.blue}, inactive:{bg:T.greyBg,color:T.grey},
    suspended:{bg:T.greyBg,color:T.grey}, cancelled:{bg:T.redBg,color:T.red},
    flagged:{bg:T.redBg,color:T.red}, rejected:{bg:T.redBg,color:T.red},
    removed:{bg:T.redBg,color:T.red}, unassigned:{bg:T.yellowBg,color:T.yellow},
    'in-transit':{bg:T.blueBg,color:T.blue}, customer:{bg:T.blueBg,color:T.blue},
    vendor:{bg:T.brandLight,color:T.brand}, admin:{bg:T.greenBg,color:T.green},
    driver:{bg:T.yellowBg,color:T.yellow}, refunded:{bg:T.blueBg,color:T.blue},
    unpaid:{bg:T.yellowBg,color:T.yellow}, dismissed:{bg:T.greyBg,color:T.grey},
    Spam:{bg:T.yellowBg,color:T.yellow}, Fraud:{bg:T.redBg,color:T.red},
    Misleading:{bg:T.brandLight,color:T.brand}, Duplicate:{bg:T.greyBg,color:T.grey},
  };
  const s = map[type] ?? {bg:T.greyBg,color:T.grey};
  return (
    <span style={{display:'inline-flex',alignItems:'center',gap:5,padding:'3px 9px',borderRadius:99,background:s.bg,color:s.color,fontFamily:T.font,fontSize:'0.67rem',fontWeight:600,letterSpacing:'0.03em',whiteSpace:'nowrap'}}>
      <span style={{width:5,height:5,borderRadius:'50%',background:s.color,flexShrink:0}}/>
      {children}
    </span>
  );
}

function SectionHeader({ icon, title, sub, action }) {
  return (
    <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'14px 20px',borderBottom:`1px solid ${T.border}`,background:T.cream,flexWrap:'wrap',gap:10}}>
      <div style={{display:'flex',alignItems:'center',gap:10}}>
        <div style={{width:32,height:32,borderRadius:8,background:T.brand,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
          <i className={`fa-solid ${icon}`} style={{color:'#fff',fontSize:'0.78rem'}}/>
        </div>
        <div>
          <div style={{fontWeight:700,fontSize:'0.88rem',color:T.text}}>{title}</div>
          {sub&&<div style={{fontSize:'0.7rem',color:T.muted}}>{sub}</div>}
        </div>
      </div>
      {action&&<div className="sh-action">{action}</div>}
    </div>
  );
}

function Th({children}) {
  return <th style={{padding:'10px 16px',textAlign:'left',fontSize:'0.62rem',fontWeight:700,letterSpacing:'0.1em',textTransform:'uppercase',color:T.muted,background:T.cream,borderBottom:`1px solid ${T.border}`,whiteSpace:'nowrap'}}>{children}</th>;
}
function Td({children,style}) {
  return <td style={{padding:'11px 16px',fontSize:'0.79rem',color:T.text,borderBottom:`1px solid ${T.border}`,...style}}>{children}</td>;
}

function ActionBtn({icon,label,variant='outline',onClick,small}) {
  const [hov,setHov]=useState(false);
  const s={
    outline:{bg:hov?T.sand:'#fff',      bd:`1.5px solid ${T.border}`,           cl:T.text},
    primary:{bg:hov?T.brandDark:T.brand, bd:'none',                             cl:'#fff'},
    danger: {bg:hov?T.redBg:'#fff',     bd:`1.5px solid ${hov?'#fca5a5':T.border}`, cl:hov?T.red:T.grey},
    success:{bg:hov?'#bbf7d0':T.greenBg,bd:`1.5px solid #86efac`,              cl:T.green},
  }[variant]??{bg:'#fff',bd:`1.5px solid ${T.border}`,cl:T.text};
  return (
    <button onClick={onClick} onMouseEnter={()=>setHov(true)} onMouseLeave={()=>setHov(false)}
      style={{display:'inline-flex',alignItems:'center',gap:5,padding:small?'5px 9px':'7px 13px',borderRadius:8,border:s.bd,background:s.bg,color:s.cl,fontFamily:T.font,fontSize:'0.71rem',fontWeight:600,cursor:'pointer',transition:'all 0.15s',whiteSpace:'nowrap'}}>
      {icon&&<i className={`fa-solid ${icon}`} style={{fontSize:'0.6rem'}}/>}
      {label}
    </button>
  );
}

function FilterPills({options,value,onChange}) {
  return (
    <div className="pill-scroll">
      {options.map(o=>(
        <button key={o} onClick={()=>onChange(o)}
          style={{padding:'5px 11px',borderRadius:99,border:`1.5px solid ${value===o?T.brand:T.border}`,background:value===o?T.brand:'#fff',color:value===o?'#fff':T.muted,fontFamily:T.font,fontSize:'0.71rem',fontWeight:600,cursor:'pointer',textTransform:'capitalize',transition:'all 0.15s',whiteSpace:'nowrap',flexShrink:0}}>
          {o}
        </button>
      ))}
    </div>
  );
}

function SearchBar({value,onChange,placeholder}) {
  return (
    <div style={{position:'relative'}}>
      <i className="fa-solid fa-magnifying-glass" style={{position:'absolute',left:10,top:'50%',transform:'translateY(-50%)',color:T.muted,fontSize:'0.7rem'}}/>
      <input value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder||'Search…'}
        style={{paddingLeft:30,paddingRight:12,paddingTop:8,paddingBottom:8,borderRadius:9,border:`1.5px solid ${T.border}`,background:'#fff',fontFamily:T.font,fontSize:'0.77rem',color:T.text,width:190,outline:'none',maxWidth:'100%'}}/>
    </div>
  );
}

function MiniStat({label,value,icon,color,icolor}) {
  return (
    <div style={{background:'#fff',borderRadius:14,padding:'16px 18px',border:`1px solid ${T.border}`}}>
      <div style={{display:'flex',alignItems:'center',gap:12}}>
        <div style={{width:40,height:40,borderRadius:10,background:color,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
          <i className={`fa-solid ${icon}`} style={{color:icolor,fontSize:'0.88rem'}}/>
        </div>
        <div style={{minWidth:0}}>
          <div style={{fontSize:'0.66rem',color:T.muted,fontWeight:500,textTransform:'uppercase',letterSpacing:'0.06em',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{label}</div>
          <div style={{fontSize:'1.3rem',fontWeight:700,color:T.text}}>{value}</div>
        </div>
      </div>
    </div>
  );
}

const CustomTooltip=({active,payload,label})=>{
  if(!active||!payload?.length)return null;
  return (
    <div style={{background:'#fff',border:`1px solid ${T.border}`,borderRadius:10,padding:'10px 14px',fontSize:12,fontFamily:T.font}}>
      <p style={{fontWeight:700,marginBottom:6,color:T.text}}>{label}</p>
      {payload.map(p=><p key={p.name} style={{color:p.color||p.fill,margin:'3px 0',fontWeight:500}}>{p.name}: <strong>{p.value}</strong></p>)}
    </div>
  );
};

/* ─── Mock data ──────────────────────────────────────────────── */
const USERS=[
  {id:'u1',name:'James Obi',      email:'james@example.com', role:'customer',status:'active',   joined:'Apr 12, 2026',orders:14,spend:'$312'},
  {id:'u2',name:'Amara Diallo',   email:'amara@example.com', role:'vendor',  status:'active',   joined:'Mar 3, 2026', orders:0, spend:'—'},
  {id:'u3',name:'Kwame Asante',   email:'kwame@example.com', role:'customer',status:'active',   joined:'Feb 20, 2026',orders:7, spend:'$188'},
  {id:'u4',name:'Fatou Mbaye',    email:'fatou@example.com', role:'driver',  status:'active',   joined:'Jan 15, 2026',orders:0, spend:'—'},
  {id:'u5',name:'Chisom Eze',     email:'chisom@example.com',role:'customer',status:'suspended',joined:'Dec 2, 2025', orders:3, spend:'$44'},
  {id:'u6',name:'Olu Adeleke',    email:'olu@example.com',   role:'vendor',  status:'inactive', joined:'Nov 8, 2025', orders:0, spend:'—'},
  {id:'u7',name:'Nadia Traoré',   email:'nadia@example.com', role:'customer',status:'active',   joined:'Apr 28, 2026',orders:2, spend:'$62'},
  {id:'u8',name:'Kofi Mensah',    email:'kofi@example.com',  role:'admin',   status:'active',   joined:'Jan 1, 2026', orders:0, spend:'—'},
];
const VENDORS=[
  {id:'v1',name:'Sunrise Eats',   category:'Food & Beverage',revenue:'$4,820',orders:102,rating:4.8,flags:2,status:'pending', joined:'Apr 1, 2026'},
  {id:'v2',name:'Fresh Basket',   category:'Grocery',        revenue:'$3,150',orders:78, rating:4.5,flags:0,status:'approved',joined:'Mar 10, 2026'},
  {id:'v3',name:'Urban Flavors',  category:'Restaurant',     revenue:'$6,400',orders:145,rating:4.7,flags:1,status:'review',  joined:'Feb 22, 2026'},
  {id:'v4',name:'Spice Garden',   category:'Food & Beverage',revenue:'$2,980',orders:54, rating:3.9,flags:4,status:'flagged', joined:'Jan 5, 2026'},
  {id:'v5',name:'Coastal Kitchen',category:'Catering',       revenue:'$5,200',orders:89, rating:4.6,flags:0,status:'approved',joined:'Dec 15, 2025'},
  {id:'v6',name:'Mama Africa',    category:'Traditional',    revenue:'$1,400',orders:31, rating:4.9,flags:0,status:'pending', joined:'Apr 29, 2026'},
];
const DELIVERIES=[
  {id:'d1',order:'#AL-0091',driver:'Felix Okafor',pickup:'23 Maple Ave', dropoff:'88 King St',   distance:'3.2 km',fee:'$6.50', status:'delivered', assigned:'May 3, 2026'},
  {id:'d2',order:'#AL-0090',driver:'Grace Nwosu', pickup:'14 Oak Rd',    dropoff:'5 Queen Blvd', distance:'5.8 km',fee:'$9.00', status:'in-transit', assigned:'May 3, 2026'},
  {id:'d3',order:'#AL-0089',driver:'—',           pickup:'7 Elm St',     dropoff:'32 Park Dr',   distance:'2.1 km',fee:'$5.00', status:'unassigned', assigned:'—'},
  {id:'d4',order:'#AL-0088',driver:'Felix Okafor',pickup:'55 Cedar Ln',  dropoff:'19 River Rd',  distance:'6.4 km',fee:'$10.50',status:'in-transit', assigned:'May 2, 2026'},
  {id:'d5',order:'#AL-0087',driver:'Bayo Salami', pickup:'3 Pine Cres',  dropoff:'101 Lakeshore',distance:'8.0 km',fee:'$12.00',status:'delivered',  assigned:'May 1, 2026'},
  {id:'d6',order:'#AL-0086',driver:'Grace Nwosu', pickup:'44 Birch Ave', dropoff:'67 South St',  distance:'4.1 km',fee:'$7.50', status:'cancelled',  assigned:'May 1, 2026'},
];
const LISTINGS=[
  {id:'l1',name:'Jollof Rice Mix 500g',     vendor:'Sunrise Eats',   category:'Spices',   price:'$12.99',stock:84, status:'active',  featured:true},
  {id:'l2',name:'Egusi Soup Base',           vendor:'Mama Africa',    category:'Sauces',   price:'$9.50', stock:0,  status:'active',  featured:false},
  {id:'l3',name:'Suya Spice Blend',          vendor:'Urban Flavors',  category:'Spices',   price:'$7.25', stock:3,  status:'active',  featured:false},
  {id:'l4',name:'Palm Oil 1L',               vendor:'Fresh Basket',   category:'Oils',     price:'$11.00',stock:200,status:'active',  featured:true},
  {id:'l5',name:'Ogbono Seeds 200g',         vendor:'Coastal Kitchen',category:'Seeds',    price:'$6.75', stock:55, status:'inactive',featured:false},
  {id:'l6',name:'Chin Chin Snack Pack',      vendor:'Spice Garden',   category:'Snacks',   price:'$4.99', stock:12, status:'active',  featured:false},
  {id:'l7',name:'Zobo Hibiscus Drink 500ml', vendor:'Fresh Basket',   category:'Beverages',price:'$3.50', stock:0,  status:'inactive',featured:false},
];
const ORDERS=[
  {id:'o1',num:'#AL-0091',customer:'James Obi',   vendor:'Sunrise Eats',   date:'May 3, 2026', items:3,total:'$42.00',payment:'paid',    status:'delivered'},
  {id:'o2',num:'#AL-0090',customer:'Amara Diallo',vendor:'Fresh Basket',   date:'May 3, 2026', items:5,total:'$28.50',payment:'paid',    status:'shipped'},
  {id:'o3',num:'#AL-0089',customer:'Kwame Asante',vendor:'Urban Flavors',  date:'May 2, 2026', items:2,total:'$61.75',payment:'paid',    status:'preparing'},
  {id:'o4',num:'#AL-0088',customer:'Fatou Mbaye', vendor:'Spice Garden',   date:'May 2, 2026', items:1,total:'$15.00',payment:'unpaid',  status:'pending'},
  {id:'o5',num:'#AL-0087',customer:'Chisom Eze',  vendor:'Coastal Kitchen',date:'May 1, 2026', items:4,total:'$33.20',payment:'refunded',status:'cancelled'},
  {id:'o6',num:'#AL-0086',customer:'Nadia Traoré',vendor:'Mama Africa',    date:'Apr 30, 2026',items:2,total:'$18.00',payment:'paid',    status:'delivered'},
  {id:'o7',num:'#AL-0085',customer:'Kofi Mensah', vendor:'Fresh Basket',   date:'Apr 29, 2026',items:6,total:'$74.50',payment:'paid',    status:'delivered'},
];
const MODERATION=[
  {id:'m1',type:'Review', content:'This product is absolutely terrible...',  reporter:'James Obi',   target:'Egusi Soup Base',   reason:'Spam',      status:'pending',date:'May 3, 2026'},
  {id:'m2',type:'Product',content:'Listing has misleading health claims',    reporter:'Kwame Asante',target:'Suya Spice Blend',  reason:'Misleading', status:'review', date:'May 2, 2026'},
  {id:'m3',type:'Comment',content:'Buy cheap stuff at link.xyz now!!!',      reporter:'Fatou Mbaye', target:'Post #PP-441',      reason:'Spam',       status:'removed',date:'May 1, 2026'},
  {id:'m4',type:'Review', content:'Seller is a scammer, never received...',  reporter:'Nadia Traoré',target:'Coastal Kitchen',   reason:'Fraud',      status:'review', date:'Apr 30, 2026'},
  {id:'m5',type:'Product',content:'Duplicate listing of Palm Oil 1L',        reporter:'System',      target:'Palm Oil 1L (copy)',reason:'Duplicate',  status:'pending',date:'Apr 29, 2026'},
];
const salesData=[
  {t:'W1',food:55,products:30,content:10},{t:'W2',food:60,products:40,content:15},
  {t:'W3',food:45,products:55,content:20},{t:'W4',food:70,products:25,content:18},
  {t:'W5',food:50,products:60,content:22},{t:'W6',food:80,products:35,content:12},{t:'W7',food:65,products:45,content:25},
];
const revenueData=[
  {month:'Jan',revenue:8200},{month:'Feb',revenue:9400},{month:'Mar',revenue:11200},{month:'Apr',revenue:10500},{month:'May',revenue:12800},
];
const pieData=[{name:'Food',value:52},{name:'Products',value:31},{name:'Content',value:17}];
const PIE_COLORS=[T.brand,'#D4975A',T.border];

/* ─── Views ──────────────────────────────────────────────────── */
function DashboardView() {
  const topStats=[
    {icon:'fa-dollar-sign', label:'Total Sales',     value:'$128,450',delta:'+12.4%',color:T.brandLight,icolor:T.brand},
    {icon:'fa-users',       label:'Active Customers',value:'4,821',   delta:'+5.2%', color:T.blueBg,    icolor:T.blue},
    {icon:'fa-store',       label:'Active Vendors',  value:'342',     delta:'+8.1%', color:T.greenBg,   icolor:T.green},
    {icon:'fa-bag-shopping',label:'Orders Today',    value:'1,097',   delta:'+3.7%', color:T.yellowBg,  icolor:T.yellow},
  ];
  return (
    <>
      <div className="grid-4">
        {topStats.map(c=>(
          <div key={c.label} className="stat-hover" style={{background:'#fff',borderRadius:14,padding:'18px 20px',border:`1px solid ${T.border}`}}>
            <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',marginBottom:12}}>
              <div style={{width:42,height:42,borderRadius:10,background:c.color,display:'flex',alignItems:'center',justifyContent:'center'}}>
                <i className={`fa-solid ${c.icon}`} style={{fontSize:'0.95rem',color:c.icolor}}/>
              </div>
              <span style={{fontSize:'0.68rem',fontWeight:600,color:T.green,background:T.greenBg,padding:'3px 8px',borderRadius:99}}>
                <i className="fa-solid fa-arrow-trend-up" style={{marginRight:3,fontSize:'0.58rem'}}/>{c.delta}
              </span>
            </div>
            <div style={{fontSize:'0.67rem',fontWeight:500,color:T.muted,marginBottom:3,textTransform:'uppercase',letterSpacing:'0.06em'}}>{c.label}</div>
            <div style={{fontSize:'1.4rem',fontWeight:700,color:T.text}}>{c.value}</div>
            <div style={{height:3,marginTop:12,borderRadius:2,background:`linear-gradient(90deg,${c.icolor} 0%,transparent 100%)`,opacity:0.22}}/>
          </div>
        ))}
      </div>

      <div className="grid-2">
        <div className="adm-card">
          <SectionHeader icon="fa-chart-column" title="Sales Over Time" sub="Food · Products · Content"/>
          <div style={{padding:'14px 18px 18px'}}>
            <ResponsiveContainer width="100%" height={190}>
              <BarChart data={salesData} barSize={9} barGap={2}>
                <XAxis dataKey="t" tick={{fontSize:10,fill:T.muted,fontFamily:T.font}} axisLine={false} tickLine={false}/>
                <YAxis tick={{fontSize:10,fill:T.muted,fontFamily:T.font}} axisLine={false} tickLine={false} domain={[0,100]}/>
                <Tooltip content={<CustomTooltip/>} cursor={{fill:`${T.brand}08`}}/>
                <Bar dataKey="food"     fill={T.brand}  radius={[4,4,0,0]} name="Food"/>
                <Bar dataKey="products" fill="#D4975A"  radius={[4,4,0,0]} name="Products"/>
                <Bar dataKey="content"  fill={T.border} radius={[4,4,0,0]} name="Content"/>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="adm-card">
          <SectionHeader icon="fa-store" title="Vendor Applications" sub="Awaiting review"
            action={<span style={{background:T.brandLight,color:T.brand,fontSize:'0.68rem',fontWeight:700,padding:'3px 10px',borderRadius:99}}>{VENDORS.filter(v=>v.status==='pending').length} pending</span>}/>
          <div className="tbl-scroll">
            <table>
              <thead><tr><Th>Vendor</Th><Th>Revenue</Th><Th>Status</Th><Th></Th></tr></thead>
              <tbody>
                {VENDORS.filter(v=>v.status!=='approved').slice(0,5).map((v,i,arr)=>(
                  <tr key={v.id} style={{borderBottom:i<arr.length-1?`1px solid ${T.border}`:'none'}}>
                    <Td>
                      <div style={{display:'flex',alignItems:'center',gap:8}}>
                        <div style={{width:28,height:28,borderRadius:7,background:T.brandLight,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
                          <i className="fa-solid fa-store" style={{fontSize:'0.65rem',color:T.brand}}/>
                        </div>
                        <div>
                          <div style={{fontWeight:600,fontSize:'0.79rem'}}>{v.name}</div>
                          <div style={{fontSize:'0.65rem',color:T.muted}}>{v.category}</div>
                        </div>
                      </div>
                    </Td>
                    <Td style={{fontWeight:700,color:T.brand}}>{v.revenue}</Td>
                    <Td><Badge type={v.status}>{v.status}</Badge></Td>
                    <Td>
                      <div style={{display:'flex',gap:4}}>
                        <ActionBtn icon="fa-check" label="Approve" variant="success" small/>
                        <ActionBtn icon="fa-ban"   label="Suspend" variant="danger"  small/>
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="adm-card">
        <SectionHeader icon="fa-clock-rotate-left" title="Recent Orders" sub="Latest platform activity"
          action={<ActionBtn icon="fa-arrow-right" label="View All"/>}/>
        <div className="tbl-scroll">
          <table>
            <thead><tr><Th>Order</Th><Th>Customer</Th><Th>Vendor</Th><Th>Date</Th><Th>Payment</Th><Th>Status</Th><Th>Total</Th></tr></thead>
            <tbody>
              {ORDERS.slice(0,5).map((o,i,arr)=>(
                <tr key={o.id} style={{borderBottom:i<arr.length-1?`1px solid ${T.border}`:'none'}}>
                  <Td style={{fontWeight:800}}>{o.num}</Td>
                  <Td>{o.customer}</Td>
                  <Td style={{color:T.muted}}>{o.vendor}</Td>
                  <Td style={{color:T.muted,whiteSpace:'nowrap'}}>{o.date}</Td>
                  <Td><Badge type={o.payment}>{o.payment}</Badge></Td>
                  <Td><Badge type={o.status}>{o.status}</Badge></Td>
                  <Td style={{fontWeight:800,color:T.brand,whiteSpace:'nowrap'}}>{o.total}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function UsersView() {
  const [search,setSearch]=useState('');
  const [filter,setFilter]=useState('all');
  const [users,setUsers]=useState(USERS);
  const filtered=users.filter(u=>(!search.trim()||u.name.toLowerCase().includes(search.toLowerCase())||u.email.toLowerCase().includes(search.toLowerCase()))&&(filter==='all'||u.role===filter));
  const toggle=id=>setUsers(us=>us.map(u=>u.id===id?{...u,status:u.status==='suspended'?'active':'suspended'}:u));
  return (
    <>
      <div className="grid-4">
        <MiniStat label="Total Users" value={users.length}                              icon="fa-users"     color={T.blueBg}    icolor={T.blue}/>
        <MiniStat label="Customers"   value={users.filter(u=>u.role==='customer').length} icon="fa-user"   color={T.brandLight} icolor={T.brand}/>
        <MiniStat label="Vendors"     value={users.filter(u=>u.role==='vendor').length}  icon="fa-store"   color={T.greenBg}   icolor={T.green}/>
        <MiniStat label="Suspended"   value={users.filter(u=>u.status==='suspended').length} icon="fa-user-slash" color={T.redBg} icolor={T.red}/>
      </div>
      <div className="adm-card">
        <SectionHeader icon="fa-users" title="All Users" sub={`${filtered.length} users`}
          action={<><SearchBar value={search} onChange={setSearch} placeholder="Name or email…"/><FilterPills options={['all','customer','vendor','driver','admin']} value={filter} onChange={setFilter}/></>}/>
        <div className="tbl-scroll">
          <table>
            <thead><tr><Th>User</Th><Th>Role</Th><Th>Status</Th><Th>Orders</Th><Th>Spend</Th><Th>Joined</Th><Th>Actions</Th></tr></thead>
            <tbody>
              {filtered.map((u,i,arr)=>(
                <tr key={u.id} style={{borderBottom:i<arr.length-1?`1px solid ${T.border}`:'none'}}>
                  <Td>
                    <div style={{display:'flex',alignItems:'center',gap:9}}>
                      <div style={{width:32,height:32,borderRadius:'50%',background:T.brandLight,display:'flex',alignItems:'center',justifyContent:'center',color:T.brand,fontWeight:700,fontSize:'0.78rem',flexShrink:0}}>{u.name.charAt(0)}</div>
                      <div style={{minWidth:0}}>
                        <div style={{fontWeight:600,fontSize:'0.81rem',whiteSpace:'nowrap'}}>{u.name}</div>
                        <div style={{fontSize:'0.68rem',color:T.muted,whiteSpace:'nowrap'}}>{u.email}</div>
                      </div>
                    </div>
                  </Td>
                  <Td><Badge type={u.role}>{u.role}</Badge></Td>
                  <Td><Badge type={u.status}>{u.status}</Badge></Td>
                  <Td style={{color:T.muted}}>{u.orders}</Td>
                  <Td style={{fontWeight:700,color:T.brand}}>{u.spend}</Td>
                  <Td style={{color:T.muted,whiteSpace:'nowrap'}}>{u.joined}</Td>
                  <Td>
                    <div style={{display:'flex',gap:5}}>
                      <ActionBtn icon="fa-eye" label="View" small/>
                      {u.status==='suspended'
                        ?<ActionBtn icon="fa-rotate-left" label="Restore" variant="success" small onClick={()=>toggle(u.id)}/>
                        :<ActionBtn icon="fa-user-slash"  label="Suspend" variant="danger"  small onClick={()=>toggle(u.id)}/>}
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function VendorsView() {
  const [filter,setFilter]=useState('all');
  const [vendors,setVendors]=useState(VENDORS);
  const filtered=filter==='all'?vendors:vendors.filter(v=>v.status===filter);
  const approve=id=>setVendors(vs=>vs.map(v=>v.id===id?{...v,status:'approved'}:v));
  const suspend=id=>setVendors(vs=>vs.map(v=>v.id===id?{...v,status:'suspended'}:v));
  return (
    <>
      <div className="grid-4">
        <MiniStat label="Total Vendors"  value={vendors.length}                               icon="fa-store"         color={T.brandLight} icolor={T.brand}/>
        <MiniStat label="Approved"       value={vendors.filter(v=>v.status==='approved').length} icon="fa-circle-check" color={T.greenBg}   icolor={T.green}/>
        <MiniStat label="Pending Review" value={vendors.filter(v=>v.status==='pending').length}  icon="fa-clock"        color={T.yellowBg}  icolor={T.yellow}/>
        <MiniStat label="Flagged"        value={vendors.filter(v=>v.status==='flagged').length}  icon="fa-flag"         color={T.redBg}     icolor={T.red}/>
      </div>
      <div className="adm-card">
        <SectionHeader icon="fa-store" title="Vendor Management" sub={`${filtered.length} vendors`}
          action={<FilterPills options={['all','pending','approved','flagged','review']} value={filter} onChange={setFilter}/>}/>
        <div className="tbl-scroll">
          <table>
            <thead><tr><Th>Vendor</Th><Th>Category</Th><Th>Revenue</Th><Th>Orders</Th><Th>Rating</Th><Th>Status</Th><Th>Actions</Th></tr></thead>
            <tbody>
              {filtered.map((v,i,arr)=>(
                <tr key={v.id} style={{borderBottom:i<arr.length-1?`1px solid ${T.border}`:'none'}}>
                  <Td>
                    <div style={{display:'flex',alignItems:'center',gap:9}}>
                      <div style={{width:32,height:32,borderRadius:8,background:T.brandLight,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
                        <i className="fa-solid fa-store" style={{fontSize:'0.7rem',color:T.brand}}/>
                      </div>
                      <div>
                        <div style={{fontWeight:600,fontSize:'0.81rem',whiteSpace:'nowrap'}}>{v.name}</div>
                        <div style={{fontSize:'0.67rem',color:T.muted}}>Since {v.joined}</div>
                      </div>
                    </div>
                  </Td>
                  <Td style={{color:T.muted,whiteSpace:'nowrap'}}>{v.category}</Td>
                  <Td style={{fontWeight:700,color:T.brand}}>{v.revenue}</Td>
                  <Td style={{color:T.muted}}>{v.orders}</Td>
                  <Td>
                    <span style={{display:'inline-flex',alignItems:'center',gap:4,fontWeight:600,fontSize:'0.79rem',color:T.yellow}}>
                      <i className="fa-solid fa-star" style={{fontSize:'0.65rem'}}/>{v.rating}
                    </span>
                    {v.flags>0&&<div style={{fontSize:'0.63rem',color:T.red,marginTop:1}}><i className="fa-solid fa-flag" style={{marginRight:3}}/>{v.flags} flags</div>}
                  </Td>
                  <Td><Badge type={v.status}>{v.status}</Badge></Td>
                  <Td>
                    <div style={{display:'flex',gap:4}}>
                      {v.status!=='approved' &&<ActionBtn icon="fa-check" label="Approve" variant="success" small onClick={()=>approve(v.id)}/>}
                      {v.status!=='suspended'&&<ActionBtn icon="fa-ban"   label="Suspend" variant="danger"  small onClick={()=>suspend(v.id)}/>}
                      <ActionBtn icon="fa-eye" label="View" small/>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function DeliveriesView() {
  const [filter,setFilter]=useState('all');
  const filtered=filter==='all'?DELIVERIES:DELIVERIES.filter(d=>d.status===filter);
  return (
    <>
      <div className="grid-4">
        <MiniStat label="Total Jobs"  value={DELIVERIES.length}                                    icon="fa-truck"               color={T.brandLight} icolor={T.brand}/>
        <MiniStat label="In Transit"  value={DELIVERIES.filter(d=>d.status==='in-transit').length}  icon="fa-truck-fast"          color={T.blueBg}    icolor={T.blue}/>
        <MiniStat label="Delivered"   value={DELIVERIES.filter(d=>d.status==='delivered').length}   icon="fa-circle-check"        color={T.greenBg}   icolor={T.green}/>
        <MiniStat label="Unassigned"  value={DELIVERIES.filter(d=>d.status==='unassigned').length}  icon="fa-triangle-exclamation" color={T.yellowBg}  icolor={T.yellow}/>
      </div>
      <div className="adm-card">
        <SectionHeader icon="fa-truck" title="Delivery Jobs" sub={`${filtered.length} jobs`}
          action={<FilterPills options={['all','unassigned','in-transit','delivered','cancelled']} value={filter} onChange={setFilter}/>}/>
        <div className="tbl-scroll">
          <table>
            <thead><tr><Th>Order</Th><Th>Driver</Th><Th>Pickup</Th><Th>Dropoff</Th><Th>Distance</Th><Th>Fee</Th><Th>Status</Th><Th>Actions</Th></tr></thead>
            <tbody>
              {filtered.map((d,i,arr)=>(
                <tr key={d.id} style={{borderBottom:i<arr.length-1?`1px solid ${T.border}`:'none'}}>
                  <Td style={{fontWeight:800}}>{d.order}</Td>
                  <Td>
                    {d.driver==='—'
                      ?<span style={{color:T.muted,fontStyle:'italic',fontSize:'0.76rem'}}>Unassigned</span>
                      :<div style={{display:'flex',alignItems:'center',gap:7}}>
                         <div style={{width:26,height:26,borderRadius:'50%',background:T.brandLight,display:'flex',alignItems:'center',justifyContent:'center',color:T.brand,fontWeight:700,fontSize:'0.7rem',flexShrink:0}}>{d.driver.charAt(0)}</div>
                         <span style={{fontSize:'0.79rem',whiteSpace:'nowrap'}}>{d.driver}</span>
                       </div>}
                  </Td>
                  <Td style={{color:T.muted,fontSize:'0.73rem',whiteSpace:'nowrap'}}>{d.pickup}</Td>
                  <Td style={{color:T.muted,fontSize:'0.73rem',whiteSpace:'nowrap'}}>{d.dropoff}</Td>
                  <Td style={{color:T.muted,whiteSpace:'nowrap'}}>{d.distance}</Td>
                  <Td style={{fontWeight:700,color:T.brand}}>{d.fee}</Td>
                  <Td><Badge type={d.status}>{d.status}</Badge></Td>
                  <Td>
                    <div style={{display:'flex',gap:4}}>
                      {d.status==='unassigned'&&<ActionBtn icon="fa-user-plus" label="Assign" variant="primary" small/>}
                      <ActionBtn icon="fa-eye" label="Track" small/>
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function ListingsView() {
  const [search,setSearch]=useState('');
  const [listings,setListings]=useState(LISTINGS);
  const filtered=listings.filter(l=>!search.trim()||l.name.toLowerCase().includes(search.toLowerCase())||l.vendor.toLowerCase().includes(search.toLowerCase())||l.category.toLowerCase().includes(search.toLowerCase()));
  const toggle=id=>setListings(ls=>ls.map(l=>l.id===id?{...l,status:l.status==='active'?'inactive':'active'}:l));
  return (
    <div className="adm-card">
      <SectionHeader icon="fa-list-check" title="Product Listings" sub={`${filtered.length} products`}
        action={<SearchBar value={search} onChange={setSearch} placeholder="Name, vendor, category…"/>}/>
      <div className="tbl-scroll">
        <table>
          <thead><tr><Th>Product</Th><Th>Vendor</Th><Th>Category</Th><Th>Price</Th><Th>Stock</Th><Th>Status</Th><Th>Featured</Th><Th>Actions</Th></tr></thead>
          <tbody>
            {filtered.map((l,i,arr)=>(
              <tr key={l.id} style={{borderBottom:i<arr.length-1?`1px solid ${T.border}`:'none'}}>
                <Td>
                  <div style={{display:'flex',alignItems:'center',gap:9}}>
                    <div style={{width:32,height:32,borderRadius:8,background:T.sand,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
                      <i className="fa-solid fa-box-open" style={{fontSize:'0.7rem',color:T.muted}}/>
                    </div>
                    <span style={{fontWeight:600,fontSize:'0.81rem',whiteSpace:'nowrap'}}>{l.name}</span>
                  </div>
                </Td>
                <Td style={{color:T.muted,whiteSpace:'nowrap'}}>{l.vendor}</Td>
                <Td><span style={{fontSize:'0.7rem',color:T.muted,background:T.sand,padding:'3px 8px',borderRadius:99,whiteSpace:'nowrap'}}>{l.category}</span></Td>
                <Td style={{fontWeight:700,color:T.brand}}>{l.price}</Td>
                <Td><Badge type={l.stock>5?'active':l.stock>0?'pending':'cancelled'}>{l.stock>0?`${l.stock} left`:'Out of stock'}</Badge></Td>
                <Td><Badge type={l.status}>{l.status}</Badge></Td>
                <Td>{l.featured?<span style={{color:T.yellow,fontSize:'0.77rem',fontWeight:600}}><i className="fa-solid fa-star" style={{marginRight:3}}/>Yes</span>:<span style={{color:T.muted}}>—</span>}</Td>
                <Td>
                  <div style={{display:'flex',gap:4}}>
                    <ActionBtn icon="fa-eye" label="View" small/>
                    {l.status==='active'
                      ?<ActionBtn icon="fa-eye-slash" label="Deactivate" variant="danger"  small onClick={()=>toggle(l.id)}/>
                      :<ActionBtn icon="fa-eye"       label="Activate"   variant="success" small onClick={()=>toggle(l.id)}/>}
                  </div>
                </Td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function OrdersView() {
  const [filter,setFilter]=useState('all');
  const filtered=filter==='all'?ORDERS:ORDERS.filter(o=>o.status===filter);
  const rev=ORDERS.filter(o=>o.payment==='paid').reduce((s,o)=>s+parseFloat(o.total.replace('$','')),0);
  return (
    <>
      <div className="grid-4">
        <MiniStat label="Total Orders" value={ORDERS.length}                                   icon="fa-bag-shopping" color={T.brandLight} icolor={T.brand}/>
        <MiniStat label="Revenue"      value={`$${rev.toFixed(0)}`}                            icon="fa-dollar-sign"  color={T.greenBg}   icolor={T.green}/>
        <MiniStat label="Pending"      value={ORDERS.filter(o=>o.status==='pending').length}   icon="fa-clock"        color={T.yellowBg}  icolor={T.yellow}/>
        <MiniStat label="Cancelled"    value={ORDERS.filter(o=>o.status==='cancelled').length} icon="fa-circle-xmark" color={T.redBg}     icolor={T.red}/>
      </div>
      <div className="adm-card">
        <SectionHeader icon="fa-bag-shopping" title="All Orders" sub={`${filtered.length} orders`}
          action={<FilterPills options={['all','pending','preparing','shipped','delivered','cancelled']} value={filter} onChange={setFilter}/>}/>
        <div className="tbl-scroll">
          <table>
            <thead><tr><Th>Order</Th><Th>Customer</Th><Th>Vendor</Th><Th>Date</Th><Th>Items</Th><Th>Payment</Th><Th>Status</Th><Th>Total</Th></tr></thead>
            <tbody>
              {filtered.map((o,i,arr)=>(
                <tr key={o.id} style={{borderBottom:i<arr.length-1?`1px solid ${T.border}`:'none'}}>
                  <Td style={{fontWeight:800}}>{o.num}</Td>
                  <Td style={{whiteSpace:'nowrap'}}>{o.customer}</Td>
                  <Td style={{color:T.muted,whiteSpace:'nowrap'}}>{o.vendor}</Td>
                  <Td style={{color:T.muted,whiteSpace:'nowrap'}}>{o.date}</Td>
                  <Td style={{color:T.muted}}>{o.items} items</Td>
                  <Td><Badge type={o.payment}>{o.payment}</Badge></Td>
                  <Td><Badge type={o.status}>{o.status}</Badge></Td>
                  <Td style={{fontWeight:800,color:T.brand,whiteSpace:'nowrap'}}>{o.total}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function ModerationView() {
  const [filter,setFilter]=useState('all');
  const [items,setItems]=useState(MODERATION);
  const filtered=filter==='all'?items:items.filter(m=>m.status===filter);
  const remove=id=>setItems(ms=>ms.map(m=>m.id===id?{...m,status:'removed'}:m));
  const dismiss=id=>setItems(ms=>ms.map(m=>m.id===id?{...m,status:'dismissed'}:m));
  return (
    <>
      <div className="grid-3">
        <MiniStat label="Total Reports" value={items.length}                                  icon="fa-flag"     color={T.brandLight} icolor={T.brand}/>
        <MiniStat label="Pending"       value={items.filter(m=>m.status==='pending').length}  icon="fa-clock"    color={T.yellowBg}  icolor={T.yellow}/>
        <MiniStat label="Removed"       value={items.filter(m=>m.status==='removed').length}  icon="fa-trash-can" color={T.redBg}    icolor={T.red}/>
      </div>
      <div className="adm-card">
        <SectionHeader icon="fa-shield-halved" title="Flagged Content" sub={`${filtered.length} reports`}
          action={<FilterPills options={['all','pending','review','removed','dismissed']} value={filter} onChange={setFilter}/>}/>
        <div className="tbl-scroll">
          <table>
            <thead><tr><Th>Type</Th><Th>Content</Th><Th>Target</Th><Th>Reporter</Th><Th>Reason</Th><Th>Date</Th><Th>Status</Th><Th>Actions</Th></tr></thead>
            <tbody>
              {filtered.map((m,i,arr)=>(
                <tr key={m.id} style={{borderBottom:i<arr.length-1?`1px solid ${T.border}`:'none'}}>
                  <Td><span style={{fontSize:'0.7rem',fontWeight:600,color:T.muted,background:T.sand,padding:'3px 8px',borderRadius:99,whiteSpace:'nowrap'}}>{m.type}</span></Td>
                  <Td><div style={{maxWidth:180,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',fontSize:'0.76rem',color:T.muted}}>{m.content}</div></Td>
                  <Td style={{fontWeight:600,whiteSpace:'nowrap'}}>{m.target}</Td>
                  <Td style={{color:T.muted,whiteSpace:'nowrap'}}>{m.reporter}</Td>
                  <Td><Badge type={m.reason}>{m.reason}</Badge></Td>
                  <Td style={{color:T.muted,whiteSpace:'nowrap'}}>{m.date}</Td>
                  <Td><Badge type={m.status}>{m.status}</Badge></Td>
                  <Td>
                    <div style={{display:'flex',gap:4}}>
                      {m.status!=='removed'    &&<ActionBtn icon="fa-trash-can" label="Remove"  variant="danger"  small onClick={()=>remove(m.id)}/>}
                      {m.status==='pending'    &&<ActionBtn icon="fa-check"     label="Dismiss" variant="success" small onClick={()=>dismiss(m.id)}/>}
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function ReportsView() {
  return (
    <>
      <div className="grid-2">
        <div className="adm-card">
          <SectionHeader icon="fa-chart-line" title="Monthly Revenue" sub="Jan – May 2026"/>
          <div style={{padding:'14px 18px 18px'}}>
            <ResponsiveContainer width="100%" height={210}>
              <LineChart data={revenueData}>
                <XAxis dataKey="month" tick={{fontSize:11,fill:T.muted,fontFamily:T.font}} axisLine={false} tickLine={false}/>
                <YAxis tick={{fontSize:11,fill:T.muted,fontFamily:T.font}} axisLine={false} tickLine={false} tickFormatter={v=>`$${(v/1000).toFixed(0)}k`}/>
                <Tooltip content={<CustomTooltip/>} cursor={{stroke:T.border}}/>
                <Line type="monotone" dataKey="revenue" stroke={T.brand} strokeWidth={2.5} dot={{fill:T.brand,r:4}} name="Revenue"/>
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="adm-card">
          <SectionHeader icon="fa-chart-pie" title="Sales by Category" sub="Distribution"/>
          <div style={{padding:'18px 20px',display:'flex',alignItems:'center',gap:20,flexWrap:'wrap'}}>
            <ResponsiveContainer width={170} height={170}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={48} outerRadius={78} paddingAngle={3} dataKey="value">
                  {pieData.map((_,i)=><Cell key={i} fill={PIE_COLORS[i]}/>)}
                </Pie>
                <Tooltip content={<CustomTooltip/>}/>
              </PieChart>
            </ResponsiveContainer>
            <div style={{display:'flex',flexDirection:'column',gap:12}}>
              {pieData.map((d,i)=>(
                <div key={d.name} style={{display:'flex',alignItems:'center',gap:10}}>
                  <span style={{width:11,height:11,borderRadius:3,background:PIE_COLORS[i],flexShrink:0}}/>
                  <span style={{fontSize:'0.79rem',color:T.text,fontWeight:500}}>{d.name}</span>
                  <span style={{fontSize:'0.79rem',fontWeight:700,color:T.text,marginLeft:'auto',paddingLeft:16}}>{d.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="adm-card">
        <SectionHeader icon="fa-chart-column" title="Weekly Sales by Category"/>
        <div style={{padding:'14px 18px 18px'}}>
          <ResponsiveContainer width="100%" height={210}>
            <BarChart data={salesData} barSize={11} barGap={3}>
              <XAxis dataKey="t" tick={{fontSize:11,fill:T.muted,fontFamily:T.font}} axisLine={false} tickLine={false}/>
              <YAxis tick={{fontSize:11,fill:T.muted,fontFamily:T.font}} axisLine={false} tickLine={false} domain={[0,100]}/>
              <Tooltip content={<CustomTooltip/>} cursor={{fill:`${T.brand}08`}}/>
              <Bar dataKey="food"     fill={T.brand}  radius={[4,4,0,0]} name="Food"/>
              <Bar dataKey="products" fill="#D4975A"  radius={[4,4,0,0]} name="Products"/>
              <Bar dataKey="content"  fill={T.border} radius={[4,4,0,0]} name="Content"/>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid-3">
        {[
          {label:'Avg Order Value', value:'$38.20',sub:'↑ +$2.10 vs last month',icon:'fa-receipt',       color:T.brandLight,icolor:T.brand},
          {label:'Conversion Rate', value:'3.8%',  sub:'↑ +0.4% vs last month', icon:'fa-arrow-trend-up',color:T.greenBg,   icolor:T.green},
          {label:'Refund Rate',     value:'1.2%',  sub:'↓ -0.3% vs last month', icon:'fa-rotate-left',   color:T.yellowBg,  icolor:T.yellow},
        ].map(c=>(
          <div key={c.label} style={{background:'#fff',borderRadius:14,padding:'20px',border:`1px solid ${T.border}`}}>
            <div style={{width:40,height:40,borderRadius:10,background:c.color,display:'flex',alignItems:'center',justifyContent:'center',marginBottom:12}}>
              <i className={`fa-solid ${c.icon}`} style={{color:c.icolor,fontSize:'0.9rem'}}/>
            </div>
            <div style={{fontSize:'0.67rem',color:T.muted,fontWeight:500,textTransform:'uppercase',letterSpacing:'0.06em',marginBottom:4}}>{c.label}</div>
            <div style={{fontSize:'1.4rem',fontWeight:700,color:T.text}}>{c.value}</div>
            <div style={{fontSize:'0.71rem',color:T.green,marginTop:4,fontWeight:500}}>{c.sub}</div>
          </div>
        ))}
      </div>
    </>
  );
}

function SettingsView() {
  const [notif,setNotif]=useState({orderAlerts:true,vendorApps:true,weeklyReport:false,marketing:false});
  const [platform,setPlatform]=useState({maintenance:false,newSignups:true,vendorOnboarding:true});
  const Toggle=({checked,onChange,label,sub})=>(
    <div onClick={onChange} style={{display:'flex',alignItems:'center',gap:14,padding:'13px 0',borderBottom:`1px solid ${T.border}`,cursor:'pointer',userSelect:'none'}}>
      <div style={{flex:1,minWidth:0}}>
        <div style={{fontSize:'0.83rem',fontWeight:600,color:T.text}}>{label}</div>
        {sub&&<div style={{fontSize:'0.71rem',color:T.muted,marginTop:1}}>{sub}</div>}
      </div>
      <div style={{width:40,height:22,borderRadius:11,background:checked?T.brand:T.border,position:'relative',flexShrink:0,transition:'background 0.2s'}}>
        <div style={{position:'absolute',top:3,left:checked?19:3,width:16,height:16,borderRadius:'50%',background:'#fff',boxShadow:'0 1px 4px rgba(0,0,0,0.2)',transition:'left 0.2s'}}/>
      </div>
    </div>
  );
  return (
    <>
      <div className="grid-2-settings">
        <div className="adm-card">
          <SectionHeader icon="fa-bell" title="Notifications" sub="Admin alert preferences"/>
          <div style={{padding:'4px 20px 14px'}}>
            <Toggle checked={notif.orderAlerts}  onChange={()=>setNotif(n=>({...n,orderAlerts:!n.orderAlerts}))}   label="Order Alerts"        sub="Get notified for new and updated orders"/>
            <Toggle checked={notif.vendorApps}   onChange={()=>setNotif(n=>({...n,vendorApps:!n.vendorApps}))}     label="Vendor Applications" sub="Alerts when vendors apply to join"/>
            <Toggle checked={notif.weeklyReport} onChange={()=>setNotif(n=>({...n,weeklyReport:!n.weeklyReport}))} label="Weekly Report Email" sub="Summary every Monday morning"/>
            <Toggle checked={notif.marketing}    onChange={()=>setNotif(n=>({...n,marketing:!n.marketing}))}       label="Marketing Updates"   sub="Platform announcements and releases"/>
          </div>
        </div>
        <div className="adm-card">
          <SectionHeader icon="fa-sliders" title="Platform Controls" sub="Global platform switches"/>
          <div style={{padding:'4px 20px 14px'}}>
            <Toggle checked={platform.maintenance}      onChange={()=>setPlatform(p=>({...p,maintenance:!p.maintenance}))}           label="Maintenance Mode"  sub="Takes the storefront offline"/>
            <Toggle checked={platform.newSignups}       onChange={()=>setPlatform(p=>({...p,newSignups:!p.newSignups}))}             label="New Signups"       sub="Allow new customers to register"/>
            <Toggle checked={platform.vendorOnboarding} onChange={()=>setPlatform(p=>({...p,vendorOnboarding:!p.vendorOnboarding}))} label="Vendor Onboarding" sub="Accept new vendor applications"/>
          </div>
        </div>
      </div>
      <div className="adm-card">
        <SectionHeader icon="fa-lock" title="Security" sub="Admin account security settings"/>
        <div style={{padding:'16px 20px'}}>
          <div className="grid-security">
            {[
              {label:'Change Password', icon:'fa-key',          desc:'Update your admin password'},
              {label:'Two-Factor Auth', icon:'fa-shield-halved', desc:'Enable 2FA for extra security'},
              {label:'Active Sessions', icon:'fa-desktop',       desc:'View and revoke active sessions'},
              {label:'Audit Log',       icon:'fa-scroll',        desc:'View all admin actions'},
            ].map(s=>(
              <div key={s.label} style={{display:'flex',alignItems:'center',gap:12,padding:'13px 14px',borderRadius:11,border:`1.5px solid ${T.border}`,cursor:'pointer',transition:'background 0.15s'}}
                onMouseEnter={e=>e.currentTarget.style.background=T.cream}
                onMouseLeave={e=>e.currentTarget.style.background='transparent'}>
                <div style={{width:36,height:36,borderRadius:9,background:T.brandLight,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
                  <i className={`fa-solid ${s.icon}`} style={{color:T.brand,fontSize:'0.82rem'}}/>
                </div>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontWeight:600,fontSize:'0.82rem',color:T.text}}>{s.label}</div>
                  <div style={{fontSize:'0.7rem',color:T.muted}}>{s.desc}</div>
                </div>
                <i className="fa-solid fa-chevron-right" style={{color:T.muted,fontSize:'0.68rem',flexShrink:0}}/>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

/* ─── Nav ────────────────────────────────────────────────────── */
const NAV=[
  {icon:'fa-gauge-high',    label:'Dashboard',          View:DashboardView             },
  {icon:'fa-users',         label:'Users',              View:UsersView                 },
  {icon:'fa-store',         label:'Vendors',            View:VendorsView,  badge:3     },
  {icon:'fa-truck',         label:'Deliveries',         View:DeliveriesView            },
  {icon:'fa-list-check',    label:'Listings',           View:ListingsView              },
  {icon:'fa-bag-shopping',  label:'Orders',             View:OrdersView                },
  {icon:'fa-shield-halved', label:'Content Moderation', View:ModerationView, badge:2  },
  {icon:'fa-chart-bar',     label:'Reports',            View:ReportsView               },
  {icon:'fa-gear',          label:'Settings',           View:SettingsView              },
];

/* ─── Login ──────────────────────────────────────────────────── */
function LoginScreen({onLogin}) {
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [showPw,setShowPw]=useState(false);
  const [error,setError]=useState('');
  const [loading,setLoading]=useState(false);
  const submit=()=>{
    setError('');
    if(!email.trim()||!password.trim()){setError('Please enter your email and password.');return;}
    setLoading(true);
    setTimeout(()=>{
      if(email.trim().toLowerCase()==='admin@afrolink.ca'&&password==='admin123'){onLogin();}
      else{setError('Invalid email or password.');setLoading(false);}
    },800);
  };
  return (
    <div style={{minHeight:'100vh',background:T.sand,display:'flex',alignItems:'center',justifyContent:'center',fontFamily:T.font,padding:20}}>
      <div style={{width:'100%',maxWidth:400}}>
        <div style={{textAlign:'center',marginBottom:32}}>
          <div style={{width:54,height:54,borderRadius:16,background:T.brand,display:'inline-flex',alignItems:'center',justifyContent:'center',marginBottom:14,boxShadow:`0 8px 24px ${T.brand}44`}}>
            <i className="fa-solid fa-link" style={{color:'#fff',fontSize:'1.3rem'}}/>
          </div>
          <h1 style={{fontSize:'1.45rem',fontWeight:700,color:T.text,margin:'0 0 4px'}}>Afro Link</h1>
          <p style={{fontSize:'0.75rem',color:T.muted,fontWeight:500,letterSpacing:'0.08em',textTransform:'uppercase'}}>Admin Portal</p>
        </div>
        <div style={{background:'#fff',borderRadius:18,border:`1px solid ${T.border}`,padding:'28px 28px 24px',boxShadow:'0 4px 32px rgba(0,0,0,0.07)'}}>
          <h2 style={{fontSize:'1.05rem',fontWeight:700,color:T.text,margin:'0 0 4px'}}>Welcome back</h2>
          <p style={{fontSize:'0.76rem',color:T.muted,margin:'0 0 22px'}}>Sign in to your admin account</p>
          {/* Email */}
          <div style={{marginBottom:14}}>
            <label style={{display:'block',fontSize:'0.73rem',fontWeight:600,color:T.text,marginBottom:5}}>Email address</label>
            <div style={{position:'relative'}}>
              <i className="fa-solid fa-envelope" style={{position:'absolute',left:11,top:'50%',transform:'translateY(-50%)',color:T.muted,fontSize:'0.73rem'}}/>
              <input type="email" value={email} onChange={e=>setEmail(e.target.value)} onKeyDown={e=>e.key==='Enter'&&submit()}
                placeholder="admin@afrolink.ca"
                style={{width:'100%',boxSizing:'border-box',padding:'10px 12px 10px 34px',borderRadius:10,border:`1.5px solid ${error?'#fca5a5':T.border}`,fontFamily:T.font,fontSize:'0.82rem',color:T.text,outline:'none',background:error?'#FFF5F5':'#fff',transition:'border-color 0.15s'}}
                onFocus={e=>e.target.style.borderColor=T.brand} onBlur={e=>e.target.style.borderColor=error?'#fca5a5':T.border}/>
            </div>
          </div>
          {/* Password */}
          <div style={{marginBottom:error?12:22}}>
            <label style={{display:'block',fontSize:'0.73rem',fontWeight:600,color:T.text,marginBottom:5}}>Password</label>
            <div style={{position:'relative'}}>
              <i className="fa-solid fa-lock" style={{position:'absolute',left:11,top:'50%',transform:'translateY(-50%)',color:T.muted,fontSize:'0.73rem'}}/>
              <input type={showPw?'text':'password'} value={password} onChange={e=>setPassword(e.target.value)} onKeyDown={e=>e.key==='Enter'&&submit()}
                placeholder="••••••••"
                style={{width:'100%',boxSizing:'border-box',padding:'10px 38px 10px 34px',borderRadius:10,border:`1.5px solid ${error?'#fca5a5':T.border}`,fontFamily:T.font,fontSize:'0.82rem',color:T.text,outline:'none',background:error?'#FFF5F5':'#fff',transition:'border-color 0.15s'}}
                onFocus={e=>e.target.style.borderColor=T.brand} onBlur={e=>e.target.style.borderColor=error?'#fca5a5':T.border}/>
              <i className={`fa-solid ${showPw?'fa-eye-slash':'fa-eye'}`} onClick={()=>setShowPw(s=>!s)}
                style={{position:'absolute',right:11,top:'50%',transform:'translateY(-50%)',color:T.muted,fontSize:'0.73rem',cursor:'pointer'}}/>
            </div>
          </div>
          {error&&(
            <div style={{display:'flex',alignItems:'center',gap:8,padding:'9px 11px',borderRadius:9,background:T.redBg,border:`1px solid #fca5a5`,marginBottom:14,fontSize:'0.74rem',color:T.red,fontWeight:500}}>
              <i className="fa-solid fa-circle-exclamation" style={{flexShrink:0}}/>{error}
            </div>
          )}
          <button onClick={submit} disabled={loading}
            style={{width:'100%',padding:'11px',borderRadius:10,border:'none',background:loading?T.muted:T.brand,color:'#fff',fontFamily:T.font,fontSize:'0.84rem',fontWeight:700,cursor:loading?'not-allowed':'pointer',display:'flex',alignItems:'center',justifyContent:'center',gap:8,boxShadow:`0 3px 12px ${T.brand}44`}}>
            {loading?<><i className="fa-solid fa-spinner fa-spin"/>Signing in…</>:<><i className="fa-solid fa-right-to-bracket"/>Sign In</>}
          </button>
          <p style={{textAlign:'center',fontSize:'0.7rem',color:T.muted,marginTop:18,marginBottom:0}}>
            Demo: <strong style={{color:T.text}}>admin@afrolink.ca</strong> / <strong style={{color:T.text}}>admin123</strong>
          </p>
        </div>
      </div>
    </div>
  );
}

/* ─── Root ───────────────────────────────────────────────────── */
export default function AdminDashboard() {
  const [loggedIn,setLoggedIn]=useState(false);
  const [activeNav,setActiveNav]=useState('Dashboard');
  const [sidebarOpen,setSidebarOpen]=useState(false);
  const current=NAV.find(n=>n.label===activeNav);
  const CurrentView=current?.View;

  /* Close sidebar on resize to desktop */
  useEffect(()=>{
    const handler=()=>{ if(window.innerWidth>700) setSidebarOpen(false); };
    window.addEventListener('resize',handler);
    return ()=>window.removeEventListener('resize',handler);
  },[]);

  const navigateTo=(label)=>{ setActiveNav(label); setSidebarOpen(false); };
  const logout=()=>{ setLoggedIn(false); setActiveNav('Dashboard'); setSidebarOpen(false); };

  if(!loggedIn) return <><style>{CSS}</style><LoginScreen onLogin={()=>setLoggedIn(true)}/></>;

  return (
    <>
      <style>{CSS}</style>

      {/* Sidebar overlay (mobile) */}
      <div className={`adm-overlay${sidebarOpen?' open':''}`} onClick={()=>setSidebarOpen(false)}/>

      <div className="adm-shell">

        {/* ── Sidebar ── */}
        <aside className={`adm-sidebar${sidebarOpen?' open':''}`}>
          {/* Logo */}
          <div style={{padding:'20px 18px 16px',borderBottom:'1px solid rgba(255,255,255,0.07)'}}>
            <div style={{display:'flex',alignItems:'center',gap:10}}>
              <div style={{width:34,height:34,borderRadius:9,background:T.brand,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
                <i className="fa-solid fa-link" style={{color:'#fff',fontSize:'0.85rem'}}/>
              </div>
              <div>
                <div style={{color:'#fff',fontWeight:700,fontSize:'0.88rem',lineHeight:1.2}}>Afro Link</div>
                <div style={{color:'rgba(255,255,255,0.38)',fontSize:'0.58rem',fontWeight:600,letterSpacing:'0.1em',textTransform:'uppercase'}}>Admin Portal</div>
              </div>
              {/* Close btn (mobile only, shown via CSS if needed) */}
              <button onClick={()=>setSidebarOpen(false)}
                style={{marginLeft:'auto',background:'none',border:'none',color:'rgba(255,255,255,0.4)',cursor:'pointer',fontSize:'0.9rem',display:'flex',alignItems:'center',padding:4}}>
                <i className="fa-solid fa-xmark"/>
              </button>
            </div>
          </div>

          <div style={{padding:'14px 18px 6px'}}>
            <span style={{fontSize:'0.58rem',fontWeight:700,letterSpacing:'0.12em',textTransform:'uppercase',color:'rgba(255,255,255,0.25)'}}>Main Menu</span>
          </div>

          <nav style={{flex:1,overflowY:'auto'}}>
            {NAV.map(n=>{
              const active=n.label===activeNav;
              return (
                <div key={n.label} onClick={()=>navigateTo(n.label)}
                  style={{display:'flex',alignItems:'center',gap:10,padding:'10px 18px',cursor:'pointer',fontSize:'0.8rem',fontWeight:active?600:400,background:active?T.sidebarAct:'transparent',color:active?'#fff':'rgba(255,255,255,0.52)',borderLeft:`3px solid ${active?T.brand:'transparent'}`,transition:'all 0.15s'}}
                  onMouseEnter={e=>{if(!active){e.currentTarget.style.background='rgba(255,255,255,0.05)';e.currentTarget.style.color='#fff';}}}
                  onMouseLeave={e=>{if(!active){e.currentTarget.style.background='transparent';e.currentTarget.style.color='rgba(255,255,255,0.52)';}}}>
                  <i className={`fa-solid ${n.icon}`} style={{fontSize:'0.76rem',width:15,textAlign:'center',flexShrink:0}}/>
                  <span style={{flex:1,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{n.label}</span>
                  {n.badge&&<span style={{background:T.brand,color:'#fff',fontSize:'0.57rem',fontWeight:700,padding:'2px 6px',borderRadius:99,flexShrink:0}}>{n.badge}</span>}
                </div>
              );
            })}
          </nav>

          {/* User footer */}
          <div style={{padding:'12px 18px',borderTop:'1px solid rgba(255,255,255,0.07)'}}>
            <div style={{display:'flex',alignItems:'center',gap:9}}>
              <div style={{width:30,height:30,borderRadius:'50%',background:T.brand,display:'flex',alignItems:'center',justifyContent:'center',color:'#fff',fontSize:'0.78rem',fontWeight:700,flexShrink:0}}>A</div>
              <div style={{flex:1,minWidth:0}}>
                <div style={{color:'#fff',fontSize:'0.76rem',fontWeight:600,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>Super Admin</div>
                <div style={{color:'rgba(255,255,255,0.35)',fontSize:'0.61rem',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>admin@afrolink.ca</div>
              </div>
              <i className="fa-solid fa-arrow-right-from-bracket" onClick={logout}
                style={{color:'rgba(255,255,255,0.28)',fontSize:'0.7rem',cursor:'pointer',transition:'color 0.15s',flexShrink:0}}
                onMouseEnter={e=>e.currentTarget.style.color=T.red}
                onMouseLeave={e=>e.currentTarget.style.color='rgba(255,255,255,0.28)'}/>
            </div>
          </div>
        </aside>

        {/* ── Main ── */}
        <main className="adm-main">

          {/* Topbar */}
          <div className="adm-topbar">
            <div style={{display:'flex',alignItems:'center',gap:12}}>
              {/* Hamburger */}
              <button className="adm-hamburger" onClick={()=>setSidebarOpen(s=>!s)}
                style={{width:36,height:36,borderRadius:9,border:`1.5px solid ${T.border}`,background:T.cream,color:T.text,cursor:'pointer',alignItems:'center',justifyContent:'center',fontSize:'0.85rem',flexShrink:0}}>
                <i className="fa-solid fa-bars"/>
              </button>
              <div>
                <p style={{fontSize:'0.61rem',fontWeight:600,letterSpacing:'0.12em',textTransform:'uppercase',color:T.muted}}>Admin Portal</p>
                <h1 style={{fontSize:'1.05rem',fontWeight:700,color:T.text,lineHeight:1.2}}>{activeNav}</h1>
              </div>
            </div>
            <div style={{display:'flex',alignItems:'center',gap:10}}>
              {/* Search — hidden on tablet/mobile via CSS */}
              <div className="adm-topbar-search" style={{position:'relative'}}>
                <i className="fa-solid fa-magnifying-glass" style={{position:'absolute',left:10,top:'50%',transform:'translateY(-50%)',color:T.muted,fontSize:'0.7rem'}}/>
                <input placeholder="Search…" style={{paddingLeft:30,paddingRight:12,paddingTop:8,paddingBottom:8,borderRadius:9,border:`1.5px solid ${T.border}`,background:T.cream,fontFamily:T.font,fontSize:'0.77rem',color:T.text,width:170,outline:'none'}}/>
              </div>
              {/* Bell */}
              <div style={{position:'relative',width:34,height:34,borderRadius:'50%',background:T.brandLight,display:'flex',alignItems:'center',justifyContent:'center',cursor:'pointer',flexShrink:0}}>
                <i className="fa-solid fa-bell" style={{fontSize:'0.76rem',color:T.brand}}/>
                <span style={{position:'absolute',top:5,right:5,width:8,height:8,borderRadius:'50%',background:T.red,border:'2px solid #fff'}}/>
              </div>
              {/* Avatar */}
              <div style={{display:'flex',alignItems:'center',gap:7,padding:'5px 11px',borderRadius:9,background:T.cream,border:`1.5px solid ${T.border}`,cursor:'pointer',flexShrink:0}}>
                <div style={{width:24,height:24,borderRadius:'50%',background:T.brand,display:'flex',alignItems:'center',justifyContent:'center',color:'#fff',fontSize:'0.7rem',fontWeight:700}}>A</div>
                <span className="adm-topbar-avatar-label" style={{fontSize:'0.77rem',fontWeight:600,color:T.text}}>Admin</span>
                <i className="fa-solid fa-chevron-down" style={{fontSize:'0.58rem',color:T.muted}}/>
              </div>
            </div>
          </div>

          {/* Page content */}
          <div className="adm-content">
            {CurrentView && <CurrentView/>}
          </div>
        </main>
      </div>
    </>
  );
}