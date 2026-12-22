import type { AppState } from '../app/state';
type Props = {state:AppState; failed:boolean; onEnter:()=>void; onRetry:()=>void};
export function LoadingScene({state, failed, onEnter, onRetry}:Props) {
  return <main className={`intro stage-${state}`}>
    <div className="loader-scene" aria-hidden="true">
      <div className="loader-city"><div className="city-glow"/><div className="city-portal"><i/><i/><i/></div><div className="city-block block-left"/><div className="city-block block-right"/><div className="city-skyline"/><div className="city-ground"/></div>
      <div className="holo-frame"><i className="corner corner-tl"/><i className="corner corner-tr"/><i className="corner corner-bl"/><i className="corner corner-br"/><i className="frame-line line-top"/><i className="frame-line line-bottom"/><i className="frame-spark spark-a"/><i className="frame-spark spark-b"/></div>
      <div className="speed-lines"/>
    </div>
    {state === 'loading' && <p className="loading-copy">Loading <span>—</span> 建立连接</p>}
    {state === 'reveal' && <p className="loading-copy">Reveal <span>—</span> 城市显现</p>}
    {state === 'ready' && <><p className="loading-copy">Ready <span>—</span> 等待进入</p><button className="stage-enter" onClick={onEnter}>ENTER</button></>}
    {state === 'entering' && <p className="loading-copy">Enter <span>—</span> 进入世界</p>}
    {failed && <div className="error-card"><p>The landing artwork could not be loaded.</p><button onClick={onRetry}>RETRY</button></div>}
  </main>;
}
