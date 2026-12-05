/* Shared runner: loads Pyodide, writes the project files, runs the official
   freeCodeCamp test module in the browser, and shows the result. */
(function () {
  const project = window.FCC_PROJECT;
  const statusEl = document.getElementById('status');
  const outputEl = document.getElementById('output');
  const badgeEl = document.getElementById('badge');
  const button = document.getElementById('run');
  const codeEl = document.getElementById('code');

  if (codeEl && project.solution) {
    codeEl.textContent = project.solution.trim();
  }

  function setStatus(text) {
    statusEl.textContent = text;
  }

  function showBadge(text, kind) {
    badgeEl.textContent = text;
    badgeEl.className = 'badge ' + kind;
    badgeEl.hidden = false;
  }

  async function runTests() {
    button.disabled = true;
    badgeEl.hidden = true;
    outputEl.textContent = '';
    outputEl.hidden = false;
    try {
      setStatus('Loading the Python runtime (first run takes a while)…');
      const pyodide = await loadPyodide({
        indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.27.2/full/'
      });

      setStatus('Loading numpy, pandas and matplotlib…');
      await pyodide.loadPackage(['numpy', 'pandas', 'matplotlib']);

      if (project.packages && project.packages.length) {
        setStatus('Loading ' + project.packages.join(', ') + '…');
        await pyodide.loadPackage(project.packages);
      }

      if (project.pip) {
        setStatus('Installing ' + project.pip.join(', ') + '…');
        await pyodide.loadPackage('micropip');
        const micropip = pyodide.pyimport('micropip');
        for (const name of project.pip) {
          await micropip.install(name);
        }
      }

      pyodide.FS.mkdirTree('/home/pyodide/project');
      pyodide.FS.writeFile('/home/pyodide/project/' + project.module, project.solution.trim() + '\n');

      setStatus('Loading the project data and tests…');
      for (const file of project.data || []) {
        const response = await fetch(file);
        if (!response.ok) throw new Error('Could not load ' + file);
        const buffer = new Uint8Array(await response.arrayBuffer());
        pyodide.FS.writeFile('/home/pyodide/project/' + file, buffer);
      }

      const testResponse = await fetch(project.testFile || 'test_module.py');
      if (!testResponse.ok) throw new Error('Could not load the test module');
      pyodide.FS.writeFile('/home/pyodide/project/test_module.py', await testResponse.text());

      setStatus('Running the freeCodeCamp tests…');
      const runner = `
import io, os, sys, unittest
os.chdir('/home/pyodide/project')
sys.path.insert(0, '/home/pyodide/project')
try:
    import matplotlib
    matplotlib.use('Agg')
    import matplotlib.pyplot as plt
    plt.show = lambda *a, **k: None
except Exception:
    pass
import test_module
suite = unittest.defaultTestLoader.loadTestsFromModule(test_module)
stream = io.StringIO()
result = unittest.TextTestRunner(stream=stream, verbosity=2).run(suite)
print(stream.getvalue())
print('SUMMARY %d %d %d' % (result.testsRun, len(result.failures), len(result.errors)))
`;
      pyodide.runPython(runner);

      const lines = pyodide.runPython('stream.getvalue()');
      const summary = pyodide.runPython("'SUMMARY %d %d %d' % (result.testsRun, len(result.failures), len(result.errors))");
      const safe = lines.replace(/SUMMARY \d+ \d+ \d+\s*$/, '');
      outputEl.textContent = safe.trim();
      outputEl.hidden = false;
      const [, total, failures, errors] = summary.split(' ').map(Number);
      if (failures || errors) {
        showBadge('Tests failed — ' + (total - failures - errors) + ' of ' + total + ' passed', 'fail');
        setStatus('Some tests did not pass. See the output below.');
      } else {
        showBadge('All ' + total + ' tests passed', 'pass');
        setStatus('Done — the official freeCodeCamp test suite passed.');
      }
    } catch (error) {
      setStatus('Something went wrong: ' + error.message);
      showBadge('Run failed', 'fail');
      outputEl.textContent = String(error && error.stack ? error.stack : error);
    } finally {
      button.disabled = false;
    }
  }

  button.addEventListener('click', runTests);
  if (project.autoRun) {
    runTests();
  }
})();
