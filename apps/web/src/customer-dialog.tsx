import {Component,useEffect,useId,useLayoutEffect,useRef,type ReactNode} from 'react';
import {X} from 'lucide-react';

export function WorkspaceDialog({ open, onClose, title, children, wide=false, sample=false, editor=false, returnFocus }: {
 open:boolean; onClose:()=>void; title:string; children:ReactNode; wide?:boolean; sample?:boolean; editor?:boolean; returnFocus?:HTMLElement|null;
}) {
 const dialog=useRef<HTMLDialogElement>(null);
 const heading=useId();
 useEffect(()=>{
  const element=dialog.current;
  if(editor)return;
  if(open&&!element?.open)element?.showModal();
  if(!open&&element?.open)element.close();
 },[open,editor]);
 useLayoutEffect(()=>{
  if(!editor||!open)return;
  const element=dialog.current;
  if(!element)return;
  const trigger=returnFocus??(document.activeElement instanceof HTMLElement ? document.activeElement : null);
  const viewport=window.visualViewport;
  let previousHeight=viewport?.height;
  let viewportFrame=0;
  if(previousHeight!==undefined)element.style.setProperty('--editor-viewport',previousHeight+'px');
  const resize=()=>{
   if(!viewport||viewport.height===previousHeight)return;
   const height=viewport.height;
   const shrank=previousHeight!==undefined&&height<previousHeight;
   previousHeight=height;
   element.style.setProperty('--editor-viewport',height+'px');
   cancelAnimationFrame(viewportFrame);
   if(!shrank)return;
   const focused=document.activeElement;
   if(!(focused instanceof HTMLElement)||!focused.matches('textarea,input,select,[contenteditable="true"]'))return;
   const scroll=element.querySelector<HTMLElement>('.customer-editor-scroll');
   if(!scroll?.contains(focused))return;
   viewportFrame=requestAnimationFrame(()=>{
    if(document.activeElement!==focused||!element.open)return;
    const field=focused.getBoundingClientRect();
    const clip=scroll.getBoundingClientRect();
    const visible=Math.min(field.bottom,clip.bottom)-Math.max(field.top,clip.top);
    if(visible<Math.min(44,field.height,clip.height)){
     scroll.scrollTop+=field.top-clip.top-12;
    }
   });
  };
  viewport?.addEventListener('resize',resize);
  element.showModal();
  element.querySelector<HTMLElement>('h2')?.focus({preventScroll:true});
  return()=>{
   viewport?.removeEventListener('resize',resize);
   cancelAnimationFrame(viewportFrame);
   if(element.open)element.close();
   requestAnimationFrame(()=>{
    if(document.querySelector('dialog[open]'))return;
    if(document.activeElement!==document.body&&document.activeElement?.isConnected)return;
    const fallback=document.querySelector<HTMLElement>('#obsah h1[tabindex], #obsah h2[tabindex]');
    if(trigger?.isConnected&&trigger!==document.body)trigger.focus({preventScroll:true});
    else fallback?.focus({preventScroll:true});
   });
  };
 },[open,editor,returnFocus]);
 return <dialog ref={dialog} className={`customer-dialog${wide?' customer-dialog-wide':''}${sample?' customer-dialog-sample':''}${editor?' customer-dialog-editor':''}`} aria-labelledby={heading} onClose={editor?undefined:onClose} onCancel={editor?event=>{event.preventDefault();onClose();}:undefined}>
  <header className="customer-dialog-head">
   <h2 id={heading} tabIndex={editor?-1:undefined}>{title}</h2>
   <button className="customer-dialog-close" type="button" onClick={onClose} aria-label="Zavřít"><X size={22}/></button>
  </header>
  {children}
 </dialog>;
}

function EditorLoadDialog({failed=false,onClose}:{failed?:boolean;onClose:()=>void}){
 return <WorkspaceDialog open title={failed?'Pracovní nabídku nelze otevřít':'Otevíráme pracovní nabídku'} onClose={onClose} editor>
  <div className="customer-dialog-body">
   {failed?<><p role="alert">Editor se nenačetl. Můžete okno zavřít nebo obnovit stránku a zkusit to znovu.</p><p>Obnovení stránky zahodí případné neuložené změny.</p>
    <button className="secondary" type="button" onClick={()=>window.location.reload()}>Obnovit stránku</button></>:
    <p role="status">Načítáme editor. Pokud nechcete čekat, můžete okno zavřít.</p>}
  </div>
 </WorkspaceDialog>;
}

export function EditorLoading({onClose}:{onClose:()=>void}){
 return <EditorLoadDialog onClose={onClose}/>;
}

export class EditorLoadBoundary extends Component<{open:boolean;onClose:()=>void;children:ReactNode},{failed:boolean}>{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 render(){
  if(!this.state.failed)return this.props.children;
  return this.props.open?<EditorLoadDialog failed onClose={this.props.onClose}/>:null;
 }
}
