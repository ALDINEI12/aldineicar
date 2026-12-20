/* ======================================================================
   Inicialização — Notificações e webhook PIX
   (instruções executadas na ordem original do script)
   ====================================================================== */

/* ===== Alarme da agenda (1 dia antes) ===== */
var ALARME_AGENDA_FIRED_KEY = 'aldineicar_alarme_agenda_fired';

var ALARME_AGENDA_HORA_KEY = 'aldineicar_alarme_hora';

var __alarmeAgendaTimer = null;

let realtimeChannel = null;

