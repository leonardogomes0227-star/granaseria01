import type { ReactNode } from 'react';

/** Deixa os valores de uma frase em destaque: o que falta/deve em vermelho, o que sobra/você paga para sair em verde. */
export function destacarValores(texto: string): ReactNode[] {
  return texto
    .split(/((?:Faltam|faltam|Você deve|você deve|em atraso:?|atrasadas?:?) R\$\s?[\d.,]+|(?:pagando|Sobrou|sobrou|Sobra|sobra|sobram) R\$\s?[\d.,]+(?: por mês)?)/g)
    .map((p, i) => (/^(Faltam|faltam|Você deve|você deve|em atraso|atrasad)/.test(p) ? <b key={i} className="v-neg">{p}</b> : /^(pagando|Sobrou|sobrou|Sobra|sobra|sobram)/.test(p) ? <b key={i} className="v-pos">{p}</b> : p));
}
