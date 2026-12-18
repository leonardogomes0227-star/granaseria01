import { useEffect, useState } from 'react';
import { Folha, CampoDinheiro } from './ui';
import { useUmaVez } from './umaVez';
import { darBaixa, desfazerBaixa } from './acoes';
import { getEstado } from './store';
import { faltaPagar } from './selectores';
import { toast } from '../components/ui/Toast';
import { confete, vibrar } from '../lib/celebrar';
import { brl, hoje, mesCurto, mesDe, somaMes } from './datas';
import type { GastoFixo } from './tipos';

/* ---------- "Dar baixa": o valor pago já vem preenchido e pode ser editado.
   Quem gosta de adiantar pode pagar também a do mês que vem (ou só ela, abrindo a folha com o mês seguinte). ---------- */

export function BaixaSheet({ gasto, mes, onFechar }: { gasto: GastoFixo | null; mes: string; onFechar: () => void }) {
  const [valor, setValor] = useState(0);
  const [junto, setJunto] = useState(false);
  const [valorProx, setValorProx] = useState(0);
  const envio = useUmaVez();
  const mesAtual = mesDe(hoje());
  const proximo = somaMes(mes, 1);
  const adiantando = mes > mesAtual;
  // só oferece "adiantar junto" quando está pagando a deste mês e a do mês que vem ainda não foi paga
  const podeJunto = Boolean(gasto) && mes === mesAtual && !gasto?.pagamentos[proximo];
  useEffect(() => {
    envio.soltar();
    setValor(gasto ? gasto.pagamentos[mes]?.valorPago ?? gasto.valor : 0);
    setValorProx(gasto?.valor ?? 0);
    setJunto(false);
  }, [gasto, mes, envio]);
  const total = valor + (junto && podeJunto ? valorProx : 0);
  return (
    <Folha aberta={Boolean(gasto)} onFechar={onFechar} titulo={gasto ? `${adiantando ? 'Adiantar' : 'Pagar'} ${gasto.nome}` : ''}>
      <p className="gs-sub">
        {adiantando
          ? `Você está pagando agora a conta de ${mesCurto(mes)}. O dinheiro sai deste mês e ${mesCurto(mes)} já começa com ela paga.`
          : `Conta de ${mesCurto(mes)}. Se pagou outro valor, é só ajustar.`}
      </p>
      <CampoDinheiro rotulo={adiantando ? `Valor pago (${mesCurto(mes)})` : 'Valor pago'} valor={valor} onChange={setValor} grande />
      {podeJunto && (
        <label className="bx-junto">
          <input type="checkbox" checked={junto} onChange={(ev) => setJunto(ev.target.checked)} />
          <span><b>Adiantar também a de {mesCurto(proximo)}</b><small>Pague as duas de uma vez. O mês que vem já começa com ela paga.</small></span>
        </label>
      )}
      {podeJunto && junto && <CampoDinheiro rotulo={`Valor de ${mesCurto(proximo)}`} valor={valorProx} onChange={setValorProx} />}
      {podeJunto && junto && valorProx > 0 && <p className="gs-nota">Sai agora {brl(total)}: {brl(valor)} de {mesCurto(mes)} e {brl(valorProx)} de {mesCurto(proximo)}.</p>}
      <div className="gs-acoes">
        <button type="button" className="gs-btn sec" onClick={onFechar}>Cancelar</button>
        <button
          type="button"
          className="gs-btn"
          disabled={envio.ocupado || !(valor > 0) || (junto && podeJunto && !(valorProx > 0))}
          onClick={() => {
            envio.tentar(() => {
              if (!gasto || !darBaixa(gasto.id, mes, valor)) return false;
              const id = gasto.id;
              const duas = junto && podeJunto && darBaixa(id, proximo, valorProx);
              const falta = adiantando ? 0 : faltaPagar(getEstado(), mes);
              const resto = adiantando ? '' : falta > 0.005 ? ` · faltam ${brl(falta)} este mês` : ' · todas as contas do mês em dia 🎉';
              toast(
                (duas ? `${gasto.nome} paga: ${mesCurto(mes)} e ${mesCurto(proximo)} (${brl(total)})` : `${gasto.nome} ${adiantando ? `adiantada (${mesCurto(mes)})` : 'paga'}: ${brl(valor)}`) + resto,
                { acao: { rotulo: 'Desfazer', onClick: () => { desfazerBaixa(id, mes); if (duas) desfazerBaixa(id, proximo); } } },
              );
              if (!adiantando) { vibrar(falta > 0.005 ? 25 : 60); confete(falta > 0.005 ? 'pequeno' : 'grande'); }
              onFechar();
              return true;
            });
          }}
        >
          {adiantando ? 'Confirmar adiantamento' : junto && podeJunto ? 'Pagar as duas' : 'Confirmar pagamento'}
        </button>
      </div>
    </Folha>
  );
}
