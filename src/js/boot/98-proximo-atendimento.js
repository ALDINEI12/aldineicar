/* Atualiza o cartão "Próximo atendimento" a cada minuto (só com a aba Agenda aberta). */
setInterval(function () {
  var aba = document.getElementById('aba-agenda');
  if (!aba || aba.style.display === 'none' || document.hidden) return;
  if (typeof renderProximoAtendimento === 'function') { try { renderProximoAtendimento(); } catch (e) {} }
}, 60000);
