/* Generic form-driven Python app: loads Pyodide with the project's Python code,
   builds a menu of operations from APP.ops, and calls the Python functions. */
(function () {
  const APP = window.APP;
  const menuEl = document.getElementById('menu');
  const formEl = document.getElementById('fields');
  const runBtn = document.getElementById('run');
  const statusEl = document.getElementById('status');
  const resultEl = document.getElementById('result');
  const imageEl = document.getElementById('figure');
  const codeEl = document.getElementById('code');

  if (codeEl) codeEl.textContent = APP.code.trim();

  let pyodide = null;
  let current = APP.ops[0];

  function setStatus(text) { statusEl.textContent = text; }

  async function boot() {
    runBtn.disabled = true;
    setStatus('Loading the Python runtime (one-time, about 30 MB)…');
    pyodide = await loadPyodide({ indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.27.2/full/' });
    const packages = ['numpy', 'matplotlib'].concat(APP.packages || []);
    setStatus('Loading ' + packages.join(', ') + '…');
    await pyodide.loadPackage(packages);
    if (APP.pip && APP.pip.length) {
      await pyodide.loadPackage('micropip');
      const micropip = pyodide.pyimport('micropip');
      for (const name of APP.pip) await micropip.install(name);
    }
    pyodide.runPython("import matplotlib\nmatplotlib.use('Agg')\nimport matplotlib.pyplot as plt\nplt.show = lambda *a, **k: None");
    await pyodide.runPythonAsync(APP.code);
    setStatus('Ready. Pick an operation and press Run.');
    runBtn.disabled = false;
  }

  function renderMenu() {
    APP.ops.forEach((op, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = op.label;
      button.className = index === 0 ? 'op active' : 'op';
      button.addEventListener('click', () => {
        document.querySelectorAll('.op').forEach(b => b.classList.remove('active'));
        button.classList.add('active');
        current = op;
        renderFields();
      });
      menuEl.appendChild(button);
    });
  }

  function renderFields() {
    formEl.innerHTML = '';
    resultEl.textContent = '';
    imageEl.hidden = true;
    const help = document.createElement('p');
    help.className = 'help';
    help.textContent = current.help || '';
    formEl.appendChild(help);

    (current.fields || []).forEach(field => {
      const label = document.createElement('label');
      label.textContent = field.label;
      let input;
      if (field.type === 'textarea') {
        input = document.createElement('textarea');
        input.rows = 7;
      } else {
        input = document.createElement('input');
        input.type = 'text';
      }
      input.value = field.value !== undefined ? field.value : '';
      input.placeholder = field.placeholder || '';
      input.dataset.key = field.key;
      label.appendChild(input);
      formEl.appendChild(label);
    });
  }

  async function run() {
    if (!pyodide) return;
    runBtn.disabled = true;
    resultEl.hidden = false;
    imageEl.hidden = true;
    try {
      const args = (current.fields || []).map(field => {
        const input = formEl.querySelector('[data-key="' + field.key + '"]');
        return input ? input.value : '';
      });
      const fn = pyodide.globals.get(current.fn);
      const raw = fn(...args);
      const output = String(raw);
      fn.destroy && fn.destroy();

      if (output.indexOf('FIGURE:') === 0) {
        const parts = output.slice(7).split('|||');
        imageEl.src = 'data:image/png;base64,' + parts[0];
        imageEl.hidden = false;
        resultEl.textContent = parts.slice(1).join('\n');
      } else {
        resultEl.textContent = output;
      }
      setStatus('Done.');
    } catch (error) {
      resultEl.textContent = 'Error: ' + (error && error.message ? error.message : error);
      setStatus('That input did not work — check the values and try again.');
    } finally {
      runBtn.disabled = false;
    }
  }

  runBtn.addEventListener('click', run);
  renderMenu();
  renderFields();
  boot().catch(error => {
    setStatus('Could not start Python: ' + error.message);
  });
})();
