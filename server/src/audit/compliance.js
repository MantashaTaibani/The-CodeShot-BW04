// Indicative mappings, not legal advice. DPDP Rules 6-8 commence 13 May 2027.
const m=(framework,ref,why)=>({framework,ref,why})
export const MAP={
 safeguard:m('DPDP','Act s.8(5); Rules 2025 r.6 (from 13 May 2027)','Requires reasonable security safeguards to prevent personal data breaches.'),
 dpdpLogs:m('DPDP','Rules 2025 r.6 (from 13 May 2027)','Logs and monitoring support breach detection; logs are to be kept for one year.'),
 retention:m('DPDP','Act s.8(7); Rules 2025 r.8','Personal data should be erased when its purpose is served, unless law requires retention.'),
 notice:m('DPDP','Act ss.4-6','Processing needs a lawful, specified purpose with notice and consent or a permitted use.'),
 certLogs:m('CERT-In','Directions of 28 April 2022: logs','ICT system logs are to be kept securely for a rolling 180 days within India.'),
 certTime:m('CERT-In','Directions of 28 April 2022: time sync','Clocks are to follow NIC or NPL NTP, or a source traceable to them.'),
 certIncident:m('CERT-In','Directions of 28 April 2022: reporting','Reportable cyber incidents must be notified to CERT-In within 6 hours of noticing them.')}
