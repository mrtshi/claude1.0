export default function Header() {
 return <header className="polair-header"><div className="polair-header-inner">
  <a href="/" className="polair-brand" aria-label="Polair — главная">
   <img src="/polair-symbol.svg" alt="" aria-hidden="true"/>
   <span className="polair-brand-word">POLAIR</span>
  </a>
  <div className="polair-header-caption"><span className="polair-header-indicator"/><span>СЕРВИС И МОНИТОРИНГ ОБОРУДОВАНИЯ</span></div>
  <a href="/" className="polair-header-home">Система поддержки <span>↗</span></a>
 </div></header>;
}
