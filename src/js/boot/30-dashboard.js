/* ======================================================================
   Inicialização — Dashboard e resumo financeiro
   (instruções executadas na ordem original do script)
   ====================================================================== */

document.addEventListener('click', function (e) {
  const c = e.target.closest && e.target.closest('.dash-st');
  if (!c) return;
  const k = c.classList.contains('dash-st-pend') ? 'pend' : c.classList.contains('dash-st-serv') ? 'serv' : c.classList.contains('dash-st-ok') ? 'ok' : c.classList.contains('dash-st-pago') ? 'pago' : null;
  if (k) abrirJanelaStatusDash(k);
});

/* ---------- Editor de PDF ---------- */
const PE_CAMPOS = [
  ['pe-titulo', 'titulo'], ['pe-cor', 'cor'], ['pe-data', 'data'],
  ['pe-emp-nome', 'emp.nome'], ['pe-emp-cnpj', 'emp.cnpj'], ['pe-emp-end', 'emp.end'], ['pe-emp-cep', 'emp.cep'],
  ['pe-emp-fone', 'emp.fone'], ['pe-emp-email', 'emp.email'], ['pe-emp-pix', 'emp.pix'],
  ['pe-cli-nome', 'cli.nome'], ['pe-cli-end', 'cli.end'], ['pe-cli-tel', 'cli.tel'], ['pe-cli-cidade', 'cli.cidade'],
  ['pe-vei-modelo', 'vei.modelo'], ['pe-vei-placa', 'vei.placa'], ['pe-vei-ano', 'vei.ano'], ['pe-vei-cor', 'vei.cor'], ['pe-vei-avaliador', 'vei.avaliador'],
  ['pe-servico', 'servico'], ['pe-total-manual', 'totalManual'], ['pe-obs', 'obs'], ['pe-pix-chave', 'pix.chave'], ['pe-pix-cidade', 'pix.cidade']
];

const PE_CHECKS = [['pe-logo', 'logo'], ['pe-total-auto', 'totalAuto'], ['pe-assin', 'assinatura'], ['pe-pix-ativo', 'pix.ativo']];

