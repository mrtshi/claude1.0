import { useState } from "react";
export default function Header() {
 const [logoFailed,setLogoFailed]=useState(false);
 return <header className="polair-header"><div className="polair-header-inner">
  <a href="/" className="polair-brand" aria-label="Polair — главная">{!logoFailed?<img src="https://www.polair.com/local/templates/cult/img/logo.svg" alt="Polair" onError={()=>setLogoFailed(true)}/>:<span>POLAIR</span>}</a>
  <div className="polair-header-caption"><span className="polair-header-indicator"/><span>СЕРВИС И МОНИТОРИНГ ОБОРУДОВАНИЯ</span></div>
  <a href="/" className="polair-header-home">Система поддержки <span>↗</span></a>
 </div></header>;
}