// Runs the project's Python engine in the visitor's browser. Nothing entered leaves this page.
import { loadPyodide } from './py/pyodide.mjs';
const ready = (async () => {
  const [py, net, code] = await Promise.all([
    loadPyodide({ indexURL: 'py/' }),
    fetch('network.json').then(r => { if (!r.ok) throw Error('network.json ' + r.status); return r.text(); }),
    fetch('engine.zip').then(r => { if (!r.ok) throw Error('engine.zip ' + r.status); return r.arrayBuffer(); })]);
  py.unpackArchive(code, 'zip', { extractDir: '/app' });
  py.globals.set('net_json', net);
  py.runPython(`
import json, sys
sys.path.insert(0, '/app')
from lwd.engine.week import Engine, check_week
engine = Engine(json.loads(net_json))
def ask(text):
    return json.dumps(check_week(engine, json.loads(text)), ensure_ascii=False)
`);
  return py.globals.get('ask');
})();
ready.then(() => postMessage({ ready: true }), e => postMessage({ failed: String(e) }));
onmessage = async e => {
  try { const ask = await ready; postMessage({ id: e.data.id, result: JSON.parse(ask(JSON.stringify(e.data.trips))) }); }
  catch (x) { postMessage({ id: e.data.id, error: String(x) }); }
};
