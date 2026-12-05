import {Component,type ReactNode} from 'react';
import {Link,useLocation} from 'react-router-dom';
import {ArrowRight,Layers3} from 'lucide-react';
import {privacyPath} from './privacy';
import {publicOfferExamplePath,workspacePaths} from './workspace-route';
import './account-workspace.css';

export function WorkspaceGate({loading,failed,onSignIn,onRetry}:{loading:boolean;failed:boolean;onSignIn:()=>void;onRetry:()=>void}){
 const {pathname}=useLocation();
 const startingOffer=pathname.toLowerCase().replace(/\/$/,'')===workspacePaths.newOffer;
 return <main className="saas-gate" id="obsah" tabIndex={-1}>
  <Link className="saas-brand" to="/" aria-label="tendr.ai úvod"><span><Layers3 size={20} aria-hidden="true"/></span>tendr.ai</Link>
  <div className="saas-card saas-gate-card"><p className="saas-kicker">SOUKROMÝ PRACOVNÍ PROSTOR</p><h1>Pracovní prostor</h1>
   {loading?<p role="status">Ověřujeme přihlášení…</p>:failed?<><p role="alert">Přihlášení se teď nepodařilo ověřit. Vaše nabídky jsme nezobrazili.</p><button className="secondary" onClick={onRetry}>Zkusit znovu</button></>:<>
    {startingOffer?<>
     <p>Přihlaste se nebo si vytvořte účet a zvolte způsob přípravy.</p>
     <ul aria-label="Způsoby přípravy nabídky">
      <li><strong>Zakázka z NEN:</strong> AI pomůže připravit návrh z dostupných podkladů. Analýza využívá kredity.</li>
      <li><strong>Ruční nabídka pro E-ZAK a jiné profily:</strong> Začnete vlastním textem bez kreditu. Do účtu se neukládá. Word nebo zálohu JSON stáhnete ručně.</li>
     </ul>
     <p>Text ani údaje z veřejné ukázky se nepřenášejí. Kontrolu a podání zajišťujete vy.</p>
    </>:<p>Přihlaste se, abyste mohli pokračovat v uložených nabídkách nebo připravit novou.</p>}
    <button className="primary" onClick={onSignIn}>Přihlásit se <ArrowRight size={17} aria-hidden="true"/></button>
    {startingOffer&&<Link className="saas-text-link saas-demo-back" to={publicOfferExamplePath}>Zpět k veřejné ukázce <ArrowRight size={15} aria-hidden="true"/></Link>}
   </>}
  </div>
  <Link className="saas-gate-privacy" to={privacyPath}>Ochrana osobních údajů</Link>
 </main>;
}

function WorkspaceMessage({children}:{children:ReactNode}){
 return <main className="saas-gate" id="obsah" tabIndex={-1}>
  <Link className="saas-brand" to="/" aria-label="tendr.ai úvod"><span><Layers3 size={20} aria-hidden="true"/></span>tendr.ai</Link>
  <div className="saas-card saas-gate-card"><p className="saas-kicker">SOUKROMÝ PRACOVNÍ PROSTOR</p><h1>Pracovní prostor</h1>{children}</div>
  <Link className="saas-gate-privacy" to={privacyPath}>Ochrana osobních údajů</Link>
 </main>;
}

export function WorkspaceLoading(){
 return <WorkspaceMessage><p role="status">Načítáme pracovní prostor…</p></WorkspaceMessage>;
}

export class WorkspaceLoadBoundary extends Component<{children:ReactNode},{failed:boolean}>{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 render(){
  if(!this.state.failed)return this.props.children;
  return <WorkspaceMessage><p role="alert">Pracovní prostor se nepodařilo zobrazit.</p>
   <button type="button" className="secondary" onClick={()=>window.location.reload()}>Obnovit stránku</button>
  </WorkspaceMessage>;
 }
}
