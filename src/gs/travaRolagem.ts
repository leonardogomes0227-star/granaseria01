/* Trava a rolagem da página enquanto uma janela (folha, Midas) está aberta. Conta quantas pedem, para não destravar cedo demais. */
let pedidos = 0;
export function travarRolagem(): () => void {
  pedidos += 1;
  document.documentElement.classList.add('gs-travado');
  let solto = false;
  return () => {
    if (solto) return;
    solto = true;
    pedidos = Math.max(0, pedidos - 1);
    if (pedidos === 0) document.documentElement.classList.remove('gs-travado');
  };
}
