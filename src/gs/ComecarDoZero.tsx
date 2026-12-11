import { useState } from 'react';
import { PALAVRA_ZERAR, baixarCopiaDosDados, zerarMeusDados } from './zerarDados';
import { Confirmar } from './ui';
import { toast } from '../components/ui/Toast';

/** O mesmo "limpar tudo", na frente: primeiro a cópia, depois a palavra ZERAR. Não desloga e não cancela a assinatura. */
export function ComecarDoZero() {
  const [confirmar, setConfirmar] = useState(false);
  const [baixou, setBaixou] = useState(false);
  return (
    <section className="gs-card" id="zerar" aria-label="Começar do zero">
      <b>Começar do zero</b>
      <p className="gs-sub" style={{ margin: '4px 0 8px' }}>Apaga contas, gastos, dívidas e metas para você começar de novo. Seu login e sua assinatura continuam. Nada disso sai sem você confirmar.</p>
      <p className="gs-nota">O primeiro passo é guardar uma cópia. Se arrepender, dá para trazer o arquivo de volta em Meus dados.</p>
      <div className="gs-acoes">
        <button type="button" className="gs-btn" onClick={() => { baixarCopiaDosDados(); setBaixou(true); }}>Baixar uma cópia dos meus dados</button>
        <button type="button" className="gs-btn sec" onClick={() => setConfirmar(true)}>{baixou ? 'Já baixei, quero zerar' : 'Zerar mesmo assim'}</button>
      </div>
      <Confirmar
        aberta={confirmar}
        titulo="Zerar tudo?"
        texto="Isso apaga os números deste aparelho, da sua conta e do WhatsApp. O login e a assinatura ficam. Não dá para desfazer sem a cópia que você baixou."
        digitar={PALAVRA_ZERAR}
        rotulo="Zerar agora"
        onCancelar={() => setConfirmar(false)}
        onConfirmar={() => {
          void zerarMeusDados().then((ok) => {
            if (!ok) {
              toast('Não consegui zerar a cópia guardada. Nada foi apagado neste aparelho. Confira a internet e tente de novo.');
              setConfirmar(false);
              return;
            }
            window.location.assign('/');
          });
        }}
      />
    </section>
  );
}
