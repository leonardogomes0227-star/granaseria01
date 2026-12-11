import { AREAS_BASICAS, AREAS_MODO, gravarModo, modoBasico, useModo, type AreaModo } from './modoSimples';

/** A pessoa escolhe o que vê. Esconder não apaga nada. */
export function EscolherModo({ aoEscolher }: { aoEscolher?: () => void } = {}) {
  const modo = useModo();
  const escolha = modo.tipo === 'escolha' ? modo.areas : modo.tipo === 'basico' ? AREAS_BASICAS : AREAS_MODO.map((a) => a.id);
  const marcar = (id: AreaModo) => {
    const tem = escolha.includes(id);
    const areas = tem ? escolha.filter((a) => a !== id) : [...escolha, id];
    gravarModo(areas.length >= AREAS_MODO.length ? { tipo: 'completo' } : { tipo: 'escolha', areas });
    aoEscolher?.();
  };
  return (
    <div>
      <div className="gs-acoes">
        <button type="button" className={`gs-btn ${modo.tipo === 'basico' ? 'cheio' : 'sec'}`} onClick={() => { gravarModo(modoBasico()); aoEscolher?.(); }}>Só o básico: contas, dívidas e receitas</button>
        <button type="button" className={`gs-btn ${modo.tipo === 'completo' ? 'cheio' : 'sec'}`} onClick={() => { gravarModo({ tipo: 'completo' }); aoEscolher?.(); }}>Mostrar tudo</button>
      </div>
      <p className="gs-nota">Ou marque só o que você quer ver. O que ficar de fora continua no app: é só tocar em Mostrar tudo.</p>
      <div className="gs-chips" role="group" aria-label="O que aparece">
        {AREAS_MODO.map((a) => (
          <button key={a.id} type="button" className={`gs-chip ${modo.tipo === 'completo' || escolha.includes(a.id) ? 'on' : ''}`} aria-pressed={modo.tipo === 'completo' || escolha.includes(a.id)} onClick={() => marcar(a.id)}>{a.titulo}</button>
        ))}
      </div>
    </div>
  );
}
