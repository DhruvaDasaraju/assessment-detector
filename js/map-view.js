/* Switching between the map views */
/* ---------- map switching ---------- */
const HINTS={net:'Each dot is a student. Lines join files that share wording; thicker means more alike. Drag dots to untangle, hover to see links, click a dot to list its pairs, click a line to compare.',
  mat:'Each square is one pair. Darker means more alike; red is worth a look. Hover for the score and click to compare.',
  hist:'How alike every pair is. Drag the red line to set what counts as worth a look. Click a bar to list just those pairs.'};
function drawMap(rebuild){
  if(document.getElementById('map').hidden)return;
  $$('.mtabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.v===ui.view));
  $('#pNet').hidden=ui.view!=='net';$('#pMat').hidden=ui.view!=='mat';$('#pHist').hidden=ui.view!=='hist';
  $('#hint').textContent=HINTS[ui.view];$('#legend').hidden=ui.view==='hist';
  if(!res)return;
  if(ui.view==='net'){if(rebuild||net.stale)buildNet();else{place();kick(.05)}}
  else if(ui.view==='mat')drawMatrix();else drawHist();
}
