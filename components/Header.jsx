import { useState } from "react";

export default function Header() {
  const [logoFailed, setLogoFailed] = useState(false);
  return (
    <header className="finance-header">
      <div className="finance-header-inner">
        <a href="/" className="finance-brand" aria-label="Polair — главная">
          {!logoFailed ? (
            <img
              src="https://www.polair.com/local/templates/cult/img/logo.svg"
              alt="Polair"
              onError={() => setLogoFailed(true)}
            />
          ) : <span>POLAIR</span>}
        </a>
        <div className="finance-header-note">
          <span className="finance-header-dot" />
          СИСТЕМА ОТСЛЕЖИВАНИЯ РЕМОНТА
        </div>
        <a className="finance-header-link" href="#tracking-query">Проверить заявку <span>↗</span></a>
      </div>
    </header>
  );
}
